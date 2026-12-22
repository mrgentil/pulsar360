import { BadRequestException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AccountType, Prisma, Role } from '@prisma/client';
import * as argon2 from 'argon2';
import { randomBytes } from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import type { AuthUser } from '../common/current-user';
import { hashToken, newToken } from '../common/tokens';
import { MailerService } from '../mailer/mailer.service';
import { resetPasswordTemplate } from '../mailer/templates/reset-password';
import { verifyEmailTemplate } from '../mailer/templates/verify-email';
import { PrismaService } from '../prisma.service';
import { access, publicAccess } from '../billing/plans';
import { LoginDto } from './dto/login.dto';
import { OnboardingDto, ProfileDto } from './dto/profile.dto';
import { RegisterDto } from './dto/register.dto';

export type OAuthIntent = { accountType: AccountType; organization: string | null };

export type OAuthProfile = {
  provider: 'google' | 'facebook';
  providerId: string;
  email?: string;
  name?: string;
  avatarUrl?: string;
};

type Purpose = 'verify' | 'reset';
const MINUTE = 60_000;
const LIFETIME: Record<Purpose, number> = { verify: 30 * MINUTE, reset: 60 * MINUTE };
const PUBLIC = {
  id: true,
  email: true,
  name: true,
  role: true,
  isEmailVerified: true,
  avatarUrl: true,
  accountType: true,
  organization: true,
  organizationLogoUrl: true,
  bio: true,
  socials: true,
} as const;

/** Identifiant lisible et unique pour une marque créée à l'inscription */
const brandSlug = (name: string) => {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 22)
    .replace(/-+$/, '');
  return `${base || 'marque'}-${randomBytes(3).toString('hex')}`;
};

const hashPassword = (password: string) => argon2.hash(password, { type: argon2.argon2id });
const randomPassword = () => hashPassword(randomBytes(32).toString('hex'));

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private mailer: MailerService,
  ) {}

  private sign(user: { id: string; email: string }) {
    return this.jwt.sign({ sub: user.id, email: user.email, jti: uuidv4() });
  }

  private frontUrl(path: string) {
    return `${(process.env.FRONT_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')}${path}`;
  }

  /** Crée un lien à usage unique, et annule les précédents du même type. */
  private async issueToken(userId: string, purpose: Purpose) {
    const token = newToken();
    await this.prisma.$transaction([
      this.prisma.verificationToken.deleteMany({ where: { userId, purpose, usedAt: null } }),
      this.prisma.verificationToken.create({
        data: { userId, purpose, token: hashToken(token), expiresAt: new Date(Date.now() + LIFETIME[purpose]) },
      }),
    ]);
    return token;
  }

  /** Consomme un lien : deux clics simultanés ne passent pas deux fois. */
  private async consumeToken(tx: Prisma.TransactionClient, token: string, purpose: Purpose) {
    const where = { token: hashToken(token), purpose, usedAt: null, expiresAt: { gt: new Date() } };
    const used = await tx.verificationToken.updateMany({ where, data: { usedAt: new Date() } });
    if (used.count !== 1) throw new BadRequestException('Lien invalide ou expiré');
    const { userId } = await tx.verificationToken.findUniqueOrThrow({ where: { token: where.token } });
    return userId;
  }

  private async sendVerification(user: { id: string; email: string; name: string | null }) {
    const token = await this.issueToken(user.id, 'verify');
    await this.mailer.sendMail(
      user.email,
      'Activez votre compte Pulsar360',
      verifyEmailTemplate({ name: user.name, verifyUrl: this.frontUrl(`/auth/verify-email?token=${token}`) }),
    );
  }

  /**
   * Une entreprise ou un créateur arrive avec son espace déjà prêt.
   * Rien n'est créé si la personne possède déjà une marque.
   */
  private async createStarterSpace(
    tx: Prisma.TransactionClient,
    userId: string,
    type: AccountType | null | undefined,
    organization: string | null | undefined,
    name: string | null | undefined,
  ) {
    const brandName = type === AccountType.BRAND ? organization : type === AccountType.CREATOR ? organization || name : null;
    if (!brandName?.trim()) return;
    if (await tx.brand.count({ where: { ownerId: userId } })) return;
    await tx.brand.create({
      data: {
        name: brandName.trim().slice(0, 50),
        slug: brandSlug(brandName),
        owner: { connect: { id: userId } },
        members: { create: { userId, role: Role.OWNER } },
      },
    });
  }

  /** Le choix fait avant de cliquer sur Google ou Facebook, signé pour le retour. */
  signIntent(query: Record<string, unknown>) {
    const type = typeof query.type === 'string' ? query.type : '';
    if (!(Object.values(AccountType) as string[]).includes(type)) return undefined;
    const org = typeof query.org === 'string' ? query.org.trim().slice(0, 50) : '';
    return this.jwt.sign({ t: type, o: org }, { secret: `${process.env.JWT_SECRET}#intent`, expiresIn: '15m' });
  }

  readIntent(state: unknown): OAuthIntent | undefined {
    if (typeof state !== 'string' || !state) return undefined;
    try {
      const { t, o } = this.jwt.verify<{ t: string; o: string }>(state, { secret: `${process.env.JWT_SECRET}#intent` });
      if (!(Object.values(AccountType) as string[]).includes(t)) return undefined;
      return { accountType: t as AccountType, organization: o || null };
    } catch {
      // Jeton expiré ou modifié : la question sera posée sur le tableau de bord
      return undefined;
    }
  }

  async register(dto: RegisterDto) {
    // Même réponse que l'adresse soit déjà connue ou non
    const answer = { ok: true, message: 'Vérifiez votre boîte mail pour activer votre compte.' };
    const organization = dto.organization || null;
    if (dto.accountType === AccountType.BRAND && !organization) {
      throw new BadRequestException('Indiquez le nom de votre entreprise ou de votre marque.');
    }
    const password = await hashPassword(dto.password);
    let user: { id: string; email: string; name: string | null };
    try {
      user = await this.prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
          data: { email: dto.email, password, name: dto.name, accountType: dto.accountType, organization },
          select: { id: true, email: true, name: true },
        });
        await this.createStarterSpace(tx, created.id, dto.accountType, organization, dto.name);
        return created;
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return answer;
      throw e;
    }
    await this.sendVerification(user);
    return answer;
  }

  async resend(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (user && !user.isEmailVerified) await this.sendVerification(user);
    return { ok: true, message: 'Si un compte attend son activation, un e-mail vient de partir.' };
  }

  async verifyEmail(token: string) {
    await this.prisma.$transaction(async (tx) => {
      const id = await this.consumeToken(tx, token, 'verify');
      await tx.user.update({ where: { id }, data: { isEmailVerified: true } });
    });
    return { ok: true, message: 'E-mail vérifié. Vous pouvez vous connecter.' };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.trim().toLowerCase() } });
    // Un ancien compte Google ou Facebook peut avoir un mot de passe illisible : c'est un refus, pas une panne
    const ok = !!user && (await argon2.verify(user.password, dto.password).catch(() => false));
    if (!user || !ok) throw new UnauthorizedException('E-mail ou mot de passe incorrect');
    if (!user.isEmailVerified) {
      throw new UnauthorizedException('Compte pas encore activé. Ouvrez le lien reçu par e-mail.');
    }
    return { user: { id: user.id, email: user.email, name: user.name, role: user.role }, token: this.sign(user) };
  }

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (user) {
      const token = await this.issueToken(user.id, 'reset');
      await this.mailer.sendMail(
        user.email,
        'Changer votre mot de passe Pulsar360',
        resetPasswordTemplate({ name: user.name, resetUrl: this.frontUrl(`/auth/reset-password?token=${token}`) }),
      );
    }
    return { ok: true, message: 'Si un compte existe, un e-mail vient de partir.' };
  }

  async resetPassword(token: string, newPassword: string) {
    const password = await hashPassword(newPassword);
    await this.prisma.$transaction(async (tx) => {
      const id = await this.consumeToken(tx, token, 'reset');
      // Le lien prouve l'accès à la boîte mail. Toutes les sessions ouvertes sont fermées.
      await tx.user.update({ where: { id }, data: { password, isEmailVerified: true, passwordChangedAt: new Date() } });
    });
    return { ok: true, message: 'Mot de passe changé.' };
  }

  async oauthLogin(profile: OAuthProfile, intent?: OAuthIntent) {
    const email = profile.email?.toLowerCase().trim();
    if (!email) throw new BadRequestException(`${profile.provider} n'a pas transmis d'adresse e-mail confirmée`);

    const link = { provider: profile.provider, providerId: profile.providerId };
    const existing = await this.prisma.user.findUnique({ where: { email } });
    // Une entreprise ne crée son espace que si elle a donné son nom
    const usable = intent && !(intent.accountType === AccountType.BRAND && !intent.organization) ? intent : undefined;
    if (!existing) {
      const password = await randomPassword();
      const user = await this.prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
          data: {
            ...link,
            email,
            name: profile.name || null,
            avatarUrl: profile.avatarUrl || null,
            password,
            isEmailVerified: true,
            accountType: usable?.accountType,
            organization: usable?.organization,
          },
        });
        await this.createStarterSpace(tx, created.id, usable?.accountType, usable?.organization, created.name);
        return created;
      });
      return this.sign(user);
    }

    // Un compte sans type reçoit le choix fait sur la page d'inscription
    if (usable && !existing.accountType) {
      await this.prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: existing.id },
          data: { accountType: usable.accountType, organization: usable.organization },
        });
        await this.createStarterSpace(tx, existing.id, usable.accountType, usable.organization, existing.name);
      });
    }
    const user = await this.prisma.user.update({
      where: { id: existing.id },
      data: {
        ...link,
        avatarUrl: profile.avatarUrl || undefined,
        // Compte jamais activé : son mot de passe a pu être choisi par quelqu'un d'autre
        ...(!existing.isEmailVerified && {
          isEmailVerified: true,
          password: await randomPassword(),
          passwordChangedAt: new Date(Date.now() - 1000),
        }),
      },
    });
    return this.sign(user);
  }

  async me(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { ...PUBLIC, plan: true, planUntil: true, createdAt: true },
    });
    if (!user) return { user: null };
    const { plan, planUntil, createdAt, ...rest } = user;
    // Essai, forfait ou lecture seule : l'espace connecté affiche un bandeau selon le cas
    return { user: { ...rest, access: publicAccess(access({ plan, planUntil, createdAt, role: rest.role })) } };
  }

  /** Premier choix du type de compte, pour ceux arrivés sans (Google, Facebook, anciens comptes). */
  async onboarding(id: string, dto: OnboardingDto) {
    const organization = dto.organization || null;
    if (dto.accountType === AccountType.BRAND && !organization) {
      throw new BadRequestException('Indiquez le nom de votre entreprise ou de votre marque.');
    }
    const user = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id },
        data: { accountType: dto.accountType, organization },
        select: PUBLIC,
      });
      await this.createStarterSpace(tx, id, dto.accountType, organization, updated.name);
      return updated;
    });
    return user && this.me(id);
  }

  async updateProfile(id: string, dto: ProfileDto) {
    // Champ vidé : on efface la valeur. Réseaux vides : on ne garde que ceux remplis.
    const socials = dto.socials && Object.fromEntries(Object.entries(dto.socials).filter(([, v]) => !!v));
    const data = {
      name: dto.name,
      accountType: dto.accountType,
      organization: dto.organization === undefined ? undefined : dto.organization || null,
      bio: dto.bio === undefined ? undefined : dto.bio || null,
      socials: socials === undefined ? undefined : Object.keys(socials).length ? socials : Prisma.DbNull,
    };
    await this.prisma.user.update({ where: { id }, data });
    return this.me(id);
  }

  private async revoke(user: AuthUser) {
    await this.prisma.revokedToken.upsert({
      where: { jti: user.jti },
      update: {},
      create: { jti: user.jti, userId: user.id, expiresAt: new Date(user.exp * 1000) },
    });
    // Les jetons arrivés à expiration sont refusés d'office : inutile de les garder
    await this.prisma.revokedToken
      .deleteMany({ where: { expiresAt: { lt: new Date() } } })
      .catch((e) => this.logger.warn(`Nettoyage des sessions : ${e}`));
  }

  async logout(user: AuthUser) {
    await this.revoke(user);
    return { ok: true };
  }

  async refresh(user: AuthUser) {
    await this.revoke(user);
    return { token: this.sign(user) };
  }

  getAllUsers() {
    return this.prisma.user.findMany({ select: { ...PUBLIC, createdAt: true }, orderBy: { createdAt: 'desc' } });
  }

  async updateUserRole(requesterId: string, id: string, role: string) {
    if (!Object.values(Role).includes(role as Role)) throw new BadRequestException('Rôle invalide');
    if (requesterId === id) throw new BadRequestException('Vous ne pouvez pas modifier votre propre rôle');
    return { user: await this.prisma.user.update({ where: { id }, data: { role: role as Role }, select: PUBLIC }) };
  }
}
