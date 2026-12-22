import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ContentStatus, ContentType, Prisma } from '@prisma/client';
import { BrandsService } from '../brands/brands.service';
import { CAN_APPROVE, CAN_WRITE, requireRole } from '../brands/roles';
import type { AuthUser } from '../common/current-user';
import { hashToken, newToken } from '../common/tokens';
import { PrismaService } from '../prisma.service';
import { ListContentsDto, SaveContentDto } from './content.dto';
import { limits } from '../billing/plans';

const REVIEW_DAYS = 7;
const DAY = 24 * 60 * 60 * 1000;

const SUMMARY = {
  id: true,
  title: true,
  body: true,
  status: true,
  scheduledAt: true,
  mediaIds: true,
  updatedAt: true,
  targets: {
    select: {
      id: true,
      body: true,
      publishedAt: true,
      channelId: true,
      channel: { select: { type: true } },
    },
    orderBy: { channel: { type: 'asc' } },
  },
} satisfies Prisma.ContentSelect;

const DETAIL = {
  ...SUMMARY,
  events: {
    select: { id: true, kind: true, actorName: true, note: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
    take: 50,
  },
} satisfies Prisma.ContentSelect;

type Tx = Prisma.TransactionClient;

@Injectable()
export class ContentsService {
  constructor(
    private prisma: PrismaService,
    private brands: BrandsService,
  ) {}

  private actor(user: AuthUser) {
    return { actorId: user.id, actorName: user.name || user.email };
  }

  /** Remplace les identifiants d'images par leur adresse. */
  private async withImages<T extends { mediaIds: string[] }>(contents: T[]) {
    const ids = [...new Set(contents.flatMap((c) => c.mediaIds))];
    const media = ids.length
      ? await this.prisma.media.findMany({ where: { id: { in: ids } }, select: { id: true, url: true } })
      : [];
    return contents.map(({ mediaIds, ...content }) => ({
      ...content,
      image: media.find((m) => m.id === mediaIds[0]) ?? null,
    }));
  }

  private async detail(brandId: string, id: string) {
    const content = await this.prisma.content.findFirst({ where: { id, brandId }, select: DETAIL });
    if (!content) throw new NotFoundException('Contenu introuvable');
    return (await this.withImages([content]))[0];
  }

  async list(user: AuthUser, brandId: string, { from, to }: ListContentsDto) {
    await this.brands.assertMember(user.id, brandId);
    const scheduledAt = from || to ? { gte: from && new Date(from), lt: to && new Date(to) } : undefined;
    const contents = await this.prisma.content.findMany({
      where: { brandId, scheduledAt: scheduledAt as Prisma.DateTimeNullableFilter | undefined },
      select: SUMMARY,
      orderBy: scheduledAt ? { scheduledAt: 'asc' } : { updatedAt: 'desc' },
      take: 500,
    });
    return this.withImages(contents);
  }

  async get(user: AuthUser, brandId: string, id: string) {
    await this.brands.assertMember(user.id, brandId);
    return this.detail(brandId, id);
  }

  /** Canaux et image doivent appartenir à la marque : on ne fait pas confiance aux identifiants reçus. */
  private async checkReferences(brandId: string, dto: SaveContentDto) {
    const channelIds = dto.targets.map((t) => t.channelId);
    const [channels, media] = await Promise.all([
      this.prisma.channel.count({ where: { brandId, id: { in: channelIds } } }),
      dto.mediaId ? this.prisma.media.count({ where: { brandId, id: dto.mediaId } }) : 1,
    ]);
    if (channels !== channelIds.length) throw new BadRequestException('Un des canaux n’appartient pas à cette marque');
    if (!media) throw new BadRequestException('Cette image n’appartient pas à cette marque');
  }

  private fields(dto: SaveContentDto) {
    return {
      title: dto.title,
      body: dto.body,
      scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null,
      mediaIds: dto.mediaId ? [dto.mediaId] : [],
    };
  }

  async create(user: AuthUser, brandId: string, dto: SaveContentDto) {
    const member = await this.brands.assertMember(user.id, brandId);
    requireRole(member.role, CAN_WRITE, 'créer un contenu');
    await this.checkReferences(brandId, dto);
    await limits.content(this.prisma, brandId, user.id);

    const { id } = await this.prisma.content.create({
      data: {
        ...this.fields(dto),
        brandId,
        type: ContentType.POST,
        createdById: user.id,
        targets: { create: dto.targets.map((t) => ({ channelId: t.channelId, body: t.body || null })) },
        events: { create: { kind: 'created', ...this.actor(user) } },
      },
      select: { id: true },
    });
    return this.detail(brandId, id);
  }

  /** Toute modification annule l'accord donné et les liens envoyés : on valide ce qui sortira vraiment. */
  async update(user: AuthUser, brandId: string, id: string, dto: SaveContentDto) {
    const member = await this.brands.assertMember(user.id, brandId);
    requireRole(member.role, CAN_WRITE, 'modifier un contenu');
    await this.checkReferences(brandId, dto);
    await limits.active(this.prisma, brandId, user.id);

    await this.prisma.$transaction(async (tx) => {
      const changed = await tx.content.updateMany({
        where: {
          id,
          brandId,
          status: { not: ContentStatus.PUBLISHED },
          targets: { none: { publishedAt: { not: null } } },
        },
        data: { ...this.fields(dto), status: ContentStatus.DRAFT, approvedBy: null, approvedAt: null },
      });
      if (!changed.count) await this.explainRefusal(tx, brandId, id, 'Un contenu déjà publié ne se modifie plus');

      await tx.contentChannel.deleteMany({
        where: { contentId: id, channelId: { notIn: dto.targets.map((t) => t.channelId) } },
      });
      for (const target of dto.targets) {
        const body = target.body || null;
        await tx.contentChannel.upsert({
          where: { contentId_channelId: { contentId: id, channelId: target.channelId } },
          update: { body, status: ContentStatus.DRAFT },
          create: { contentId: id, channelId: target.channelId, body },
        });
      }
      await tx.reviewLink.deleteMany({ where: { contentId: id } });
      await tx.contentEvent.create({ data: { contentId: id, kind: 'edited', ...this.actor(user) } });
    });
    return this.detail(brandId, id);
  }

  private async explainRefusal(tx: Tx, brandId: string, id: string, message: string): Promise<never> {
    const exists = await tx.content.count({ where: { id, brandId } });
    if (!exists) throw new NotFoundException('Contenu introuvable');
    throw new ConflictException(message);
  }

  async remove(user: AuthUser, brandId: string, id: string) {
    const member = await this.brands.assertMember(user.id, brandId);
    requireRole(member.role, CAN_WRITE, 'supprimer un contenu');
    const content = await this.detail(brandId, id);
    if (content.status !== ContentStatus.DRAFT) {
      requireRole(member.role, CAN_APPROVE, 'supprimer un contenu déjà envoyé en validation');
    }
    await this.prisma.content.delete({ where: { id } });
    return { ok: true };
  }

  /** Envoie en validation et crée le lien client. Rappelée pendant l'attente, remplace le lien. */
  async submit(user: AuthUser, brandId: string, id: string) {
    const member = await this.brands.assertMember(user.id, brandId);
    requireRole(member.role, CAN_WRITE, 'demander une validation');
    await limits.active(this.prisma, brandId, user.id);
    const content = await this.detail(brandId, id);

    if (!content.targets.length) throw new BadRequestException('Choisissez au moins un canal');
    if (content.targets.some((t) => !(t.body || content.body))) throw new BadRequestException('Écrivez le texte');
    if (!content.scheduledAt) throw new BadRequestException('Choisissez une date et une heure');
    if (content.status === ContentStatus.DRAFT && content.scheduledAt < new Date()) {
      throw new BadRequestException('Cette date est déjà passée');
    }

    const token = newToken();
    const expiresAt = new Date(Date.now() + REVIEW_DAYS * DAY);
    await this.prisma.$transaction(async (tx) => {
      const changed = await tx.content.updateMany({
        where: {
          id,
          brandId,
          status: { in: [ContentStatus.DRAFT, ContentStatus.REVIEW] },
          // Le contenu vérifié plus haut doit être celui qu'on envoie
          updatedAt: content.updatedAt,
        },
        data: { status: ContentStatus.REVIEW },
      });
      if (!changed.count) await this.explainRefusal(tx, brandId, id, 'Ce contenu vient de changer. Rechargez la page.');
      await tx.contentChannel.updateMany({ where: { contentId: id }, data: { status: ContentStatus.REVIEW } });
      await tx.reviewLink.deleteMany({ where: { contentId: id } });
      await tx.reviewLink.create({ data: { contentId: id, tokenHash: hashToken(token), expiresAt } });
      if (content.status === ContentStatus.DRAFT) {
        await tx.contentEvent.create({ data: { contentId: id, kind: 'submitted', ...this.actor(user) } });
      }
    });
    return { content: await this.detail(brandId, id), review: { token, expiresAt } };
  }

  async approve(user: AuthUser, brandId: string, id: string) {
    const member = await this.brands.assertMember(user.id, brandId);
    requireRole(member.role, CAN_APPROVE, 'valider un contenu');
    await this.prisma.$transaction((tx) => this.decide(tx, id, brandId, 'approved', this.actor(user)));
    return this.detail(brandId, id);
  }

  async giveBack(user: AuthUser, brandId: string, id: string, note: string) {
    const member = await this.brands.assertMember(user.id, brandId);
    requireRole(member.role, CAN_APPROVE, 'demander une correction');
    await this.prisma.$transaction((tx) => this.decide(tx, id, brandId, 'returned', this.actor(user), note));
    return this.detail(brandId, id);
  }

  /**
   * Seul endroit où un contenu est accepté ou renvoyé, par l'équipe comme par le client.
   * La condition sur le statut garantit une seule décision, même si deux personnes répondent ensemble.
   */
  async decide(
    tx: Tx,
    id: string,
    brandId: string,
    decision: 'approved' | 'returned',
    actor: { actorId: string | null; actorName: string },
    note?: string,
  ) {
    const approved = decision === 'approved';
    const status = approved ? ContentStatus.SCHEDULED : ContentStatus.DRAFT;
    const changed = await tx.content.updateMany({
      where: { id, brandId, status: ContentStatus.REVIEW },
      data: {
        status,
        approvedBy: approved ? actor.actorName : null,
        approvedAt: approved ? new Date() : null,
      },
    });
    if (!changed.count) await this.explainRefusal(tx, brandId, id, 'Ce contenu n’attend plus de validation');
    await tx.contentChannel.updateMany({ where: { contentId: id }, data: { status } });
    await tx.reviewLink.updateMany({
      where: { contentId: id, decision: null },
      data: { decision, decidedBy: actor.actorName, decidedAt: new Date() },
    });
    await tx.contentEvent.create({ data: { contentId: id, kind: decision, note: note || null, ...actor } });
  }

  /** Publication faite à la main : on note le départ, canal par canal. */
  async markPublished(user: AuthUser, brandId: string, id: string, targetId: string, published: boolean) {
    const member = await this.brands.assertMember(user.id, brandId);
    requireRole(member.role, CAN_WRITE, 'publier');

    await this.prisma.$transaction(async (tx) => {
      // Verrou : deux canaux cochés en même temps doivent bien donner un contenu « publié »
      await tx.$queryRaw`SELECT id FROM "Content" WHERE id = ${id} FOR UPDATE`;
      const target = await tx.contentChannel.findFirst({
        where: { id: targetId, contentId: id, content: { brandId } },
        select: { publishedAt: true, content: { select: { status: true } }, channel: { select: { type: true } } },
      });
      if (!target) throw new NotFoundException('Publication introuvable');
      const ready: ContentStatus[] = [ContentStatus.SCHEDULED, ContentStatus.PUBLISHED];
      if (!ready.includes(target.content.status)) throw new ConflictException('Ce contenu n’est pas encore validé');
      if (!!target.publishedAt === published) return;

      await tx.contentChannel.update({
        where: { id: targetId },
        data: {
          publishedAt: published ? new Date() : null,
          status: published ? ContentStatus.PUBLISHED : ContentStatus.SCHEDULED,
        },
      });
      const remaining = await tx.contentChannel.count({ where: { contentId: id, publishedAt: null } });
      await tx.content.update({
        where: { id },
        data: { status: remaining ? ContentStatus.SCHEDULED : ContentStatus.PUBLISHED },
      });
      await tx.contentEvent.create({
        data: {
          contentId: id,
          kind: published ? 'published' : 'unpublished',
          note: target.channel.type,
          ...this.actor(user),
        },
      });
    });
    return this.detail(brandId, id);
  }
}
