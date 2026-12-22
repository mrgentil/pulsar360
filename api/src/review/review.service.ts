import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { access, PLANS } from '../billing/plans';
import { escapeHtml } from '../common/html';
import { hashToken } from '../common/tokens';
import { ContentsService } from '../contents/contents.service';
import { MailerService } from '../mailer/mailer.service';
import { PrismaService } from '../prisma.service';
import { ReviewDecisionDto } from './review.dto';

const GONE = 'Ce lien n’est plus valable. Demandez-en un nouveau à la personne qui vous l’a envoyé.';

/** Page de validation du client. Le lien est la seule clé : on n'expose que ce contenu, rien d'autre. */
@Injectable()
export class ReviewService {
  private readonly logger = new Logger(ReviewService.name);

  constructor(
    private prisma: PrismaService,
    private contents: ContentsService,
    private mailer: MailerService,
  ) {}

  private async find(token: string) {
    const link = await this.prisma.reviewLink.findUnique({
      where: { tokenHash: hashToken(token) },
      include: {
        content: {
          include: {
            brand: {
              select: {
                name: true,
                logoUrl: true,
                primaryColor: true,
                timezone: true,
                // Pas d'e-mail ni d'identifiant : seulement ce qui se montre au client
                owner: { select: { name: true, accountType: true, organization: true, organizationLogoUrl: true, plan: true, planUntil: true, createdAt: true, role: true } },
              },
            },
            targets: { select: { body: true, channel: { select: { type: true } } }, orderBy: { channel: { type: 'asc' } } },
          },
        },
      },
    });
    if (!link || link.expiresAt < new Date()) throw new NotFoundException(GONE);
    return link;
  }

  async view(token: string) {
    const { content, decision, decidedBy } = await this.find(token);
    const image = content.mediaIds[0]
      ? await this.prisma.media.findUnique({ where: { id: content.mediaIds[0] }, select: { url: true } })
      : null;
    const { owner, ...brand } = content.brand;
    // Essai terminé : le lien marche toujours pour le client, mais sans logo ni marque blanche
    const a = access(owner);
    const plan = a.status === 'expired' ? { agencyLogo: false, whiteLabel: false } : PLANS[a.plan];
    // Le client voit qui lui envoie le contenu quand c'est une agence ou un freelance au forfait Pro ou Agence
    const agency =
      plan.agencyLogo && (owner.accountType === 'AGENCY' || owner.accountType === 'FREELANCE')
        ? { name: owner.organization || owner.name || null, logoUrl: owner.organizationLogoUrl }
        : null;
    return {
      brand,
      agency: agency?.name ? agency : null,
      // Forfait Agence : page aux seules couleurs de l'agence
      whiteLabel: plan.whiteLabel,
      title: content.title,
      scheduledAt: content.scheduledAt,
      image: image?.url ?? null,
      versions: content.targets.map((t) => ({ channel: t.channel.type, text: t.body || content.body })),
      decision,
      decidedBy,
    };
  }

  async decide(token: string, dto: ReviewDecisionDto) {
    const { content } = await this.find(token);
    await this.prisma.$transaction((tx) =>
      this.contents.decide(
        tx,
        content.id,
        content.brandId,
        dto.decision,
        { actorId: null, actorName: `${dto.name} (par lien)` },
        dto.note,
      ),
    );
    void this.notifyAuthor(content.createdById, content.title ?? 'Sans titre', dto);
    return this.view(token);
  }

  /** La réponse du client est déjà enregistrée : un e-mail en échec ne doit pas la bloquer. */
  private async notifyAuthor(authorId: string | null, title: string, { decision, name, note }: ReviewDecisionDto) {
    if (!authorId) return;
    try {
      const author = await this.prisma.user.findUnique({ where: { id: authorId }, select: { email: true } });
      if (!author) return;
      const approved = decision === 'approved';
      await this.mailer.sendMail(
        author.email,
        approved ? `Validé : ${title}` : `À corriger : ${title}`,
        `<p>${escapeHtml(name)} ${approved ? 'a validé' : 'demande une correction sur'} « ${escapeHtml(title)} ».</p>` +
          (!approved && note ? `<p>${escapeHtml(note).replace(/\n/g, '<br>')}</p>` : ''),
      );
    } catch (e) {
      this.logger.warn(`E-mail de décision non envoyé : ${e}`);
    }
  }
}
