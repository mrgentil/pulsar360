import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { PaymentStatus, Plan, Prisma, Role } from '@prisma/client';
import { escapeHtml } from '../common/html';
import { MailerService } from '../mailer/mailer.service';
import { PrismaService } from '../prisma.service';
import { DeclarePaymentDto, OPERATORS, type Operator } from './billing.dto';
import { access, activePaidPlan, ORDER, PERIODS, PLANS, price, publicAccess, publicPlan, rank } from './plans';

const OPERATOR_LABEL: Record<Operator, string> = { MPESA: 'M-Pesa', ORANGE: 'Orange Money', AIRTEL: 'Airtel Money' };
const PAYMENT_PUBLIC = {
  id: true,
  plan: true,
  months: true,
  amount: true,
  currency: true,
  operator: true,
  phone: true,
  reference: true,
  status: true,
  note: true,
  createdAt: true,
  decidedAt: true,
} as const;

const addMonths = (from: Date, months: number) => {
  const d = new Date(from);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d;
};

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);

  constructor(
    private prisma: PrismaService,
    private mailer: MailerService,
  ) {}

  /** Numéros Mobile Money lus dans l'environnement ; un opérateur sans numéro n'est pas proposé. */
  private accounts() {
    const env: Record<Operator, string | undefined> = {
      MPESA: process.env.PAYMENT_MPESA,
      ORANGE: process.env.PAYMENT_ORANGE,
      AIRTEL: process.env.PAYMENT_AIRTEL,
    };
    return OPERATORS.filter((o) => env[o]?.trim()).map((o) => ({ id: o, label: OPERATOR_LABEL[o], number: env[o]!.trim() }));
  }

  catalog() {
    const accounts = this.accounts();
    return {
      plans: ORDER.map(publicPlan),
      periods: Object.entries(PERIODS).map(([months, billed]) => ({ months: Number(months), billed })),
      payment: accounts.length ? { beneficiary: process.env.PAYMENT_NAME?.trim() || 'Pulsar360', accounts } : null,
    };
  }

  async mine(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { plan: true, planUntil: true, createdAt: true, role: true },
    });
    const a = access(user);
    const [brands, payments] = await Promise.all([
      this.prisma.brand.count({ where: { ownerId: userId } }),
      this.prisma.payment.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 10, select: PAYMENT_PUBLIC }),
    ]);
    return {
      access: publicAccess(a),
      plan: publicPlan(a.plan),
      until: a.until,
      // Forfait payé arrivé à son terme : on le dit
      expired: user.plan !== Plan.FREE && a.status !== 'paid' && a.status !== 'admin' ? user.plan : null,
      usage: { brands },
      pending: payments.find((p) => p.status === PaymentStatus.PENDING) ?? null,
      payments,
    };
  }

  async declare(userId: string, dto: DeclarePaymentDto) {
    if (!this.accounts().some((a) => a.id === dto.operator)) {
      throw new ServiceUnavailableException('Ce moyen de paiement n’est pas encore disponible.');
    }
    // Forfait en cours : on le prolonge ou on monte, jamais on ne descend
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { plan: true, planUntil: true, createdAt: true, role: true },
    });
    if (access(user).status === 'admin') {
      throw new BadRequestException('Votre compte administrateur a déjà un accès complet, sans abonnement.');
    }
    const current = activePaidPlan(user);
    if (rank(dto.plan) < rank(current)) {
      throw new BadRequestException(
        `Votre forfait ${PLANS[current].label} est en cours : prolongez-le ou passez à un forfait supérieur.`,
      );
    }
    if (await this.prisma.payment.count({ where: { userId, status: PaymentStatus.PENDING } })) {
      throw new ConflictException('Un paiement est déjà en cours de vérification. Attendez la réponse ou annulez-le.');
    }
    let payment;
    try {
      payment = await this.prisma.payment.create({
        data: {
          userId,
          plan: dto.plan,
          months: dto.months,
          amount: price(dto.plan, dto.months),
          operator: dto.operator,
          phone: dto.phone,
          reference: dto.reference.toUpperCase(),
        },
        select: { ...PAYMENT_PUBLIC, user: { select: { email: true, name: true } } },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Cette référence de transaction a déjà été utilisée.');
      }
      throw e;
    }
    this.notifyAdmins(payment).catch((e) => this.logger.warn(`Administrateurs non prévenus : ${e}`));
    const { user: _user, ...rest } = payment;
    return rest;
  }

  async cancel(userId: string, id: string) {
    const done = await this.prisma.payment.updateMany({
      where: { id, userId, status: PaymentStatus.PENDING },
      data: { status: PaymentStatus.CANCELLED, decidedAt: new Date() },
    });
    if (!done.count) throw new NotFoundException('Aucun paiement en attente à annuler');
    return { ok: true };
  }

  // ---------- administration

  /** Tous les clients avec l'état de leur abonnement, et les chiffres clés. */
  async subscribers(filter?: string, q?: string) {
    const now = new Date();
    const soon = new Date(now.getTime() + 7 * 86_400_000);
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    // Les chiffres clés comptent toujours tout le monde ; la recherche ne filtre que la liste
    const users = await this.prisma.user.findMany({
      where: { role: { not: Role.OWNER } },
      orderBy: { createdAt: 'desc' },
      take: 500,
      select: {
        id: true,
        email: true,
        name: true,
        organization: true,
        accountType: true,
        avatarUrl: true,
        isEmailVerified: true,
        createdAt: true,
        plan: true,
        planUntil: true,
        role: true,
        _count: { select: { Brand: true } },
        payments: {
          where: { status: { in: [PaymentStatus.APPROVED, PaymentStatus.PENDING] } },
          orderBy: { createdAt: 'desc' },
          select: { amount: true, status: true, plan: true, months: true, createdAt: true, decidedAt: true },
        },
      },
    });

    const rows = users.map((u) => {
      const a = access(u, now);
      const approved = u.payments.filter((p) => p.status === PaymentStatus.APPROVED);
      const end = a.status === 'paid' ? a.until! : a.status === 'trial' ? a.trialEndsAt : null;
      return {
        id: u.id,
        email: u.email,
        name: u.name,
        organization: u.organization,
        accountType: u.accountType,
        avatarUrl: u.avatarUrl,
        verified: u.isEmailVerified,
        createdAt: u.createdAt,
        status: a.status,
        plan: a.status === 'paid' ? a.plan : null,
        // Dernier forfait payé, même terminé : utile pour relancer
        lastPlan: approved[0]?.plan ?? (u.plan !== Plan.FREE ? u.plan : null),
        endsAt: end,
        endedAt: a.status === 'expired' ? (u.planUntil && u.plan !== Plan.FREE ? u.planUntil : a.trialEndsAt) : null,
        daysLeft: end ? Math.max(0, Math.ceil((end.getTime() - now.getTime()) / 86_400_000)) : null,
        endingSoon: !!end && end <= soon,
        brands: u._count.Brand,
        paidTotal: approved.reduce((sum, p) => sum + p.amount, 0),
        paymentsCount: approved.length,
        pending: u.payments.some((p) => p.status === PaymentStatus.PENDING),
        lastPaymentAt: approved[0]?.decidedAt ?? null,
      };
    });

    const [monthRevenue, totalRevenue] = await Promise.all([
      this.prisma.payment.aggregate({ _sum: { amount: true }, where: { status: PaymentStatus.APPROVED, decidedAt: { gte: monthStart } } }),
      this.prisma.payment.aggregate({ _sum: { amount: true }, where: { status: PaymentStatus.APPROVED } }),
    ]);
    const paid = rows.filter((r) => r.status === 'paid');
    const summary = {
      total: rows.length,
      trial: rows.filter((r) => r.status === 'trial').length,
      paid: paid.length,
      byPlan: Object.fromEntries(ORDER.slice(1).map((p) => [p, paid.filter((r) => r.plan === p).length])),
      endingSoon: rows.filter((r) => r.endingSoon && (r.status === 'paid' || r.status === 'trial')).length,
      expired: rows.filter((r) => r.status === 'expired').length,
      pending: rows.filter((r) => r.pending).length,
      // Revenu mensuel récurrent : prix mensuel des forfaits payés en cours
      mrr: paid.reduce((sum, r) => sum + PLANS[r.plan!].monthly, 0),
      monthRevenue: monthRevenue._sum.amount ?? 0,
      totalRevenue: totalRevenue._sum.amount ?? 0,
    };

    const keep: Record<string, (r: (typeof rows)[number]) => boolean> = {
      trial: (r) => r.status === 'trial',
      paid: (r) => r.status === 'paid',
      soon: (r) => r.endingSoon && (r.status === 'paid' || r.status === 'trial'),
      expired: (r) => r.status === 'expired',
      pending: (r) => r.pending,
    };
    const search = q?.trim().toLowerCase();
    const found = search
      ? rows.filter((r) => [r.email, r.name, r.organization].some((v) => v?.toLowerCase().includes(search)))
      : rows;
    return { summary, subscribers: filter && keep[filter] ? found.filter(keep[filter]) : found };
  }

  /** Fiche d'un client : son abonnement, ses marques et tous ses paiements. */
  async subscriber(id: string) {
    const u = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        organization: true,
        accountType: true,
        avatarUrl: true,
        createdAt: true,
        plan: true,
        planUntil: true,
        role: true,
        Brand: { select: { id: true, name: true, logoUrl: true, createdAt: true, _count: { select: { members: true, contents: true } } }, orderBy: { createdAt: 'asc' } },
        payments: { orderBy: { createdAt: 'desc' }, select: PAYMENT_PUBLIC },
      },
    });
    if (!u || u.role === Role.OWNER) throw new NotFoundException('Client introuvable');
    const { plan, planUntil, role: _role, Brand, ...rest } = u;
    return { ...rest, access: publicAccess(access(u)), brands: Brand };
  }

  list(status?: string) {
    const where = status && status in PaymentStatus ? { status: status as PaymentStatus } : {};
    return this.prisma.payment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: { ...PAYMENT_PUBLIC, user: { select: { id: true, email: true, name: true, organization: true } } },
    });
  }

  async approve(adminId: string, id: string) {
    const now = new Date();
    const payment = await this.prisma.$transaction(async (tx) => {
      // Deux clics simultanés ne prolongent pas deux fois
      const taken = await tx.payment.updateMany({
        where: { id, status: PaymentStatus.PENDING },
        data: { status: PaymentStatus.APPROVED, decidedAt: now, decidedById: adminId },
      });
      if (!taken.count) throw new BadRequestException('Ce paiement a déjà été traité');
      const p = await tx.payment.findUniqueOrThrow({ where: { id }, include: { user: true } });
      const current = activePaidPlan(p.user, now);
      let from = now;
      if (current === p.plan && p.user.planUntil) {
        // Même forfait encore actif : on prolonge à partir de sa fin
        from = p.user.planUntil;
      } else if (current !== Plan.FREE && p.user.planUntil && rank(p.plan) > rank(current)) {
        // Forfait supérieur : les jours restants sont convertis au prorata du prix, rien n'est perdu
        const left = p.user.planUntil.getTime() - now.getTime();
        from = new Date(now.getTime() + Math.floor((left * PLANS[current].monthly) / PLANS[p.plan].monthly));
      }
      const until = addMonths(from, p.months);
      await tx.user.update({ where: { id: p.userId }, data: { plan: p.plan, planUntil: until } });
      return { ...p, until };
    });
    this.mail(
      payment.user.email,
      `Votre forfait ${PLANS[payment.plan].label} est actif`,
      `Bonjour${payment.user.name ? ' ' + escapeHtml(payment.user.name) : ''},<br><br>Nous avons bien reçu votre paiement. Votre forfait <strong>${PLANS[payment.plan].label}</strong> est actif jusqu’au ${payment.until.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.<br><br>Merci de votre confiance.`,
    );
    return { ok: true, until: payment.until };
  }

  async reject(adminId: string, id: string, note?: string) {
    const taken = await this.prisma.payment.updateMany({
      where: { id, status: PaymentStatus.PENDING },
      data: { status: PaymentStatus.REJECTED, decidedAt: new Date(), decidedById: adminId, note: note || null },
    });
    if (!taken.count) throw new BadRequestException('Ce paiement a déjà été traité');
    const p = await this.prisma.payment.findUniqueOrThrow({ where: { id }, include: { user: true } });
    this.mail(
      p.user.email,
      'Votre paiement n’a pas pu être confirmé',
      `Bonjour${p.user.name ? ' ' + escapeHtml(p.user.name) : ''},<br><br>Nous n’avons pas retrouvé votre paiement (référence ${escapeHtml(p.reference)}).${note ? `<br><br>Motif : ${escapeHtml(note)}` : ''}<br><br>Vérifiez la référence dans le SMS de votre opérateur et déclarez-le à nouveau depuis la page Abonnement.`,
    );
    return { ok: true };
  }

  private async notifyAdmins(p: { plan: Plan; amount: number; operator: string; reference: string; user: { email: string } }) {
    const admins = await this.prisma.user.findMany({ where: { role: 'OWNER' }, select: { email: true } });
    const body = `Nouveau paiement à vérifier : ${escapeHtml(p.user.email)}, forfait ${PLANS[p.plan].label}, ${(p.amount / 100).toFixed(2)} $ par ${OPERATOR_LABEL[p.operator as Operator] ?? escapeHtml(p.operator)}, référence ${escapeHtml(p.reference)}.`;
    await Promise.all(admins.map((a) => this.mailer.sendMail(a.email, 'Paiement à vérifier', body)));
  }

  private mail(to: string, subject: string, html: string) {
    this.mailer
      .sendMail(to, subject, `<div style="font-family:Arial,sans-serif;line-height:1.5;color:#0b2a40">${html}</div>`)
      .catch((e) => this.logger.warn(`E-mail non envoyé : ${e}`));
  }
}
