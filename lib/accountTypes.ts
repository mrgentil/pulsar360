export type AccountType = "AGENCY" | "BRAND" | "CREATOR" | "FREELANCE" | "MEMBER";

type Words = {
  /** Menu et titre de page */
  title: string;
  /** Bouton de création */
  add: string;
  /** Titre de la fenêtre de création */
  dialog: string;
  /** Mot au singulier, pour les phrases */
  one: string;
};

export type AccountTypeInfo = {
  value: AccountType;
  label: string;
  hint: string;
  /** Champ « nom » demandé à l'inscription */
  organization?: { label: string; question: string; step: string; required: boolean; hint?: string };
  words: Words;
};

const CLIENTS: Words = { title: "Clients", add: "Nouveau client", dialog: "Nouveau client", one: "client" };
const BRANDS: Words = { title: "Marques", add: "Nouvelle marque", dialog: "Nouvelle marque", one: "marque" };

export const ACCOUNT_TYPES: AccountTypeInfo[] = [
  {
    value: "AGENCY",
    label: "Agence",
    hint: "Vous gérez les réseaux de plusieurs clients",
    organization: { label: "Nom de l’agence", step: "Agence", question: "Comment s’appelle votre agence ?", required: false },
    words: CLIENTS,
  },
  {
    value: "BRAND",
    label: "Entreprise ou marque",
    hint: "Votre équipe gère vos propres réseaux",
    organization: {
      label: "Nom de l’entreprise ou de la marque",
      step: "Entreprise",
      question: "Comment s’appelle votre entreprise ?",
      required: true,
    },
    words: BRANDS,
  },
  {
    value: "CREATOR",
    label: "Créateur ou influenceur",
    hint: "Vous publiez sous votre nom et faites valider vos posts par les marques",
    organization: {
      label: "Nom public",
      step: "Nom public",
      question: "Sous quel nom publiez-vous ?",
      required: false,
      hint: "Sinon, votre nom sera utilisé",
    },
    words: { title: "Espaces", add: "Nouvel espace", dialog: "Nouvel espace", one: "espace" },
  },
  {
    value: "FREELANCE",
    label: "Freelance",
    hint: "Vous travaillez seul pour quelques clients",
    words: CLIENTS,
  },
  {
    value: "MEMBER",
    label: "Membre d’une équipe",
    hint: "Une agence ou une entreprise va vous ajouter",
    words: BRANDS,
  },
];

export const accountType = (value: AccountType | null | undefined) => ACCOUNT_TYPES.find((t) => t.value === value);

/** Les mots de l'espace connecté, selon le type de compte */
export const wordsFor = (value: AccountType | null | undefined) => accountType(value)?.words ?? BRANDS;
