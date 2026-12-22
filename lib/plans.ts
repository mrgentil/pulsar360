/** Même valeur que TRIAL_DAYS dans api/src/billing/plans.ts */
export const TRIAL_DAYS = 14;

export type PlanId = "FREE" | "CREATOR" | "PRO" | "AGENCY";

export type PlanCard = {
  id: PlanId;
  label: string;
  /** Prix mensuel en dollars ; l'année vaut 10 mois */
  monthly: number;
  forWho: string;
  features: string[];
  /** Mis en avant sur la page Tarifs */
  main?: boolean;
};

/** Mêmes valeurs que api/src/billing/plans.ts : changer les deux ensemble. FREE est l'essai. */
export const PLAN_CARDS: PlanCard[] = [
  {
    id: "FREE",
    label: "Essai gratuit",
    monthly: 0,
    forWho: `${TRIAL_DAYS} jours pour tout essayer`,
    features: ["Tout le forfait Pro", "5 marques", "4 personnes par marque", "Validation par lien", "Ensuite, choisissez votre forfait"],
  },
  {
    id: "CREATOR",
    label: "Créateur",
    monthly: 3,
    forWho: "Créateurs et petites entreprises",
    features: ["2 marques", "5 canaux par marque", "Contenus illimités", "2 personnes par marque", "Validation par lien"],
  },
  {
    id: "PRO",
    label: "Pro",
    monthly: 9,
    forWho: "Freelances et petites agences",
    features: ["5 marques", "5 canaux par marque", "Contenus illimités", "4 personnes par marque", "Votre logo sur la page du client"],
    main: true,
  },
  {
    id: "AGENCY",
    label: "Agence",
    monthly: 25,
    forWho: "Agences",
    features: ["15 marques", "5 canaux par marque", "Contenus illimités", "Équipe illimitée", "Page client à vos seules couleurs"],
  },
];

export const planCard = (id: string | null | undefined) => PLAN_CARDS.find((p) => p.id === id) ?? PLAN_CARDS[0];

export const usd = (dollars: number) =>
  `${dollars.toLocaleString("fr-FR", { minimumFractionDigits: Number.isInteger(dollars) ? 0 : 2 })}\u00a0$`;

export const OPERATOR_LABEL: Record<string, string> = { MPESA: "M-Pesa", ORANGE: "Orange Money", AIRTEL: "Airtel Money" };
