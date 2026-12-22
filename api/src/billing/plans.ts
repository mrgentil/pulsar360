import { ForbiddenException } from '@nestjs/common';
import { Plan, Prisma, Role } from '@prisma/client';

const UNLIMITED = Number.POSITIVE_INFINITY;

/** Durée de l'essai gratuit, à partir de la création du compte */
export const TRIAL_DAYS = 14;

export type PlanInfo = {
  label: string;
  /** Prix mensuel en cents de dollar ; l'année vaut 10 mois */
  monthly: number;
  brands: number;
  /** Personnes par marque, propriétaire compris */
  members: number;
  channels: number;
  /** Contenus créés par marque et par mois */
  contents: number;
  /** Logo de l'agence sur la page de validation */
  agencyLogo: boolean;
  /** Page de validation sans la mention Pulsar360 */
  whiteLabel: boolean;
};

/**
 * Mêmes valeurs que lib/plans.ts côté site : changer les deux ensemble.
 * FREE est l'essai : les limites du Pro pendant TRIAL_DAYS jours.
 */
export const PLANS: Record<Plan, PlanInfo> = {
  FREE: { label: 'Essai gratuit', monthly: 0, brands: 5, members: 4, channels: 5, contents: UNLIMITED, agencyLogo: true, whiteLabel: false },
  CREATOR: { label: 'Créateur', monthly: 300, brands: 2, members: 2, channels: 5, contents: UNLIMITED, agencyLogo: false, whiteLabel: false },
  PRO: { label: 'Pro', monthly: 900, brands: 5, members: 4, channels: 5, contents: UNLIMITED, agencyLogo: true, whiteLabel: false },
  AGENCY: { label: 'Agence', monthly: 2500, brands: 15, members: UNLIMITED, channels: 5, contents: UNLIMITED, agencyLogo: true, whiteLabel: true },
};

export const ORDER: Plan[] = [Plan.FREE, Plan.CREATOR, Plan.PRO, Plan.AGENCY];
export const rank = (plan: Plan) => ORDER.indexOf(plan);
export const PERIODS = { 1: 1, 12: 10 } as const; // mois payés -> mois facturés
export const price = (plan: Plan, months: 1 | 12) => PLANS[plan].monthly * PERIODS[months];

type Subscriber = { plan: Plan; planUntil: Date | null; createdAt: Date; role?: Role };
export type AccessStatus = 'admin' | 'paid' | 'trial' | 'expired';
export type Access = {
  status: AccessStatus;
  plan: Plan;
  until: Date | null;
  trialEndsAt: Date;
  /** Lecture seule : ce qui s'est terminé, quand, et le dernier forfait payé */
  ended?: 'trial' | 'plan';
  endedAt?: Date;
  lastPlan?: Plan;
};

export const trialEnd = (createdAt: Date) => new Date(createdAt.getTime() + TRIAL_DAYS * 86_400_000);

/**
 * Ce que le compte peut faire maintenant.
 * admin : l'administrateur de la plateforme, jamais bloqué.
 * paid : un forfait payé en cours. trial : les 14 premiers jours. expired : lecture seule.
 */
export function access(user: Subscriber, now = new Date()): Access {
  const trialEndsAt = trialEnd(user.createdAt);
  // Accès complet : toutes les options de l'Agence, sans aucune limite (voir limits)
  if (user.role === Role.OWNER) return { status: 'admin', plan: Plan.AGENCY, until: null, trialEndsAt };
  if (user.plan !== Plan.FREE && user.planUntil && user.planUntil > now) {
    return { status: 'paid', plan: user.plan, until: user.planUntil, trialEndsAt };
  }
  if (now < trialEndsAt) return { status: 'trial', plan: Plan.FREE, until: trialEndsAt, trialEndsAt };
  if (user.plan !== Plan.FREE && user.planUntil) {
    return { status: 'expired', plan: Plan.FREE, until: null, trialEndsAt, ended: 'plan', endedAt: user.planUntil, lastPlan: user.plan };
  }
  return { status: 'expired', plan: Plan.FREE, until: null, trialEndsAt, ended: 'trial', endedAt: trialEndsAt };
}

/** Forfait payé en cours, ou FREE. Sert aux prolongations. */
export const activePaidPlan = (user: Subscriber, now = new Date()) =>
  user.plan !== Plan.FREE && user.planUntil && user.planUntil > now ? user.plan : Plan.FREE;

export class PlanLimitException extends ForbiddenException {
  constructor(message: string) {
    super({ statusCode: 403, error: 'PLAN_LIMIT', message });
  }
}

type Db = Prisma.TransactionClient;
const SUBSCRIBER = { plan: true, planUntil: true, createdAt: true, role: true } as const;

/**
 * Accès du propriétaire de la marque : c'est lui qui paie. Refuse tout ajout si son essai est fini.
 * Renvoie null pour l'administrateur de la plateforme : aucune limite.
 */
async function ownerAccess(db: Db, ownerId: string, actorId?: string) {
  const owner = await db.user.findUniqueOrThrow({ where: { id: ownerId }, select: SUBSCRIBER });
  const a = access(owner);
  if (a.status === 'admin') return null;
  if (a.status === 'expired') {
    const self = !actorId || actorId === ownerId;
    const what = a.ended === 'plan' ? `forfait ${PLANS[a.lastPlan!].label}` : 'essai gratuit';
    throw new PlanLimitException(
      self
        ? a.ended === 'plan'
          ? `Votre ${what} est terminé. Vos données sont conservées : réactivez-le dans Abonnement pour continuer.`
          : `Votre ${what} est terminé. Vos données sont conservées : choisissez un forfait dans Abonnement pour continuer.`
        : a.ended === 'plan'
          ? `Le ${what} de cette marque est terminé. Son propriétaire doit le réactiver pour continuer.`
          : 'L’essai gratuit de cette marque est terminé. Son propriétaire doit choisir un forfait pour continuer.',
    );
  }
  return a;
}

async function ownerOf(db: Db, brandId: string) {
  return (await db.brand.findUniqueOrThrow({ where: { id: brandId }, select: { ownerId: true } })).ownerId;
}

/** Le premier forfait qui lève la limite, pour le message. */
function nextPlan(from: Plan, ok: (p: PlanInfo) => boolean) {
  return ORDER.slice(1).find((p) => rank(p) > rank(from) && ok(PLANS[p])) ?? ORDER.slice(1).find((p) => p !== from && ok(PLANS[p]));
}

function refuse(a: Access, what: string, limit: number, ok: (p: PlanInfo) => boolean) {
  const up = nextPlan(a.plan, ok);
  const name = a.status === 'trial' ? 'L’essai gratuit' : `Le forfait ${PLANS[a.plan].label}`;
  throw new PlanLimitException(
    `${name} permet ${what.replace('{n}', String(limit))}.` + (up ? ` Passez au forfait ${PLANS[up].label} dans Abonnement pour aller plus loin.` : ''),
  );
}

/** Contrôles faits avant chaque ajout. actorId : la personne qui agit, pour le message. */
export const limits = {
  async brand(db: Db, ownerId: string) {
    const a = await ownerAccess(db, ownerId);
    if (!a) return;
    const max = PLANS[a.plan].brands;
    if ((await db.brand.count({ where: { ownerId } })) >= max) refuse(a, max > 1 ? '{n} marques' : '{n} marque', max, (p) => p.brands > max);
  },

  async member(db: Db, brandId: string, actorId?: string) {
    const a = await ownerAccess(db, await ownerOf(db, brandId), actorId);
    if (!a) return;
    const max = PLANS[a.plan].members;
    if ((await db.member.count({ where: { brandId } })) >= max) refuse(a, '{n} personnes par marque', max, (p) => p.members > max);
  },

  async channel(db: Db, brandId: string, actorId?: string) {
    const a = await ownerAccess(db, await ownerOf(db, brandId), actorId);
    if (!a) return;
    const max = PLANS[a.plan].channels;
    if ((await db.channel.count({ where: { brandId } })) >= max) refuse(a, '{n} canaux par marque', max, (p) => p.channels > max);
  },

  async content(db: Db, brandId: string, actorId?: string, now = new Date()) {
    const a = await ownerAccess(db, await ownerOf(db, brandId), actorId);
    if (!a) return;
    const max = PLANS[a.plan].contents;
    if (max === UNLIMITED) return;
    const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    if ((await db.content.count({ where: { brandId, createdAt: { gte: since } } })) >= max)
      refuse(a, '{n} contenus par marque et par mois', max, (p) => p.contents > max);
  },

  /** Modifier ou envoyer un contenu : seulement si la marque est active (essai ou forfait). */
  async active(db: Db, brandId: string, actorId?: string) {
    await ownerAccess(db, await ownerOf(db, brandId), actorId);
  },
};

/** Pour l'affichage : Infinity ne passe pas en JSON. */
export const publicPlan = (plan: Plan) => {
  const p = PLANS[plan];
  const n = (v: number) => (v === UNLIMITED ? null : v);
  return { id: plan, ...p, brands: n(p.brands), members: n(p.members), channels: n(p.channels), contents: n(p.contents) };
};

export const publicAccess = (a: Access) => ({
  ...a,
  plan: publicPlan(a.plan),
  lastPlan: a.lastPlan ? publicPlan(a.lastPlan) : undefined,
  trialDays: TRIAL_DAYS,
});
