import type { ChannelType } from "./brand";

export type ContentStatus = "DRAFT" | "REVIEW" | "SCHEDULED" | "PUBLISHED" | "APPROVED" | "FAILED";

export interface ContentTarget {
  id: string;
  channelId: string;
  /** Texte propre au canal, sinon le texte commun */
  body: string | null;
  publishedAt: string | null;
  channel: { type: ChannelType };
}

export interface ContentSummary {
  id: string;
  title: string | null;
  body: string;
  status: ContentStatus;
  scheduledAt: string | null;
  updatedAt: string;
  image: { id: string; url: string } | null;
  targets: ContentTarget[];
}

export interface ContentEvent {
  id: string;
  kind: "created" | "edited" | "submitted" | "approved" | "returned" | "published" | "unpublished";
  actorName: string;
  note: string | null;
  createdAt: string;
}

export interface Content extends ContentSummary {
  events: ContentEvent[];
}

export interface SaveContentData {
  title: string;
  body: string;
  scheduledAt: string | null;
  mediaId: string | null;
  targets: { channelId: string; body: string | null }[];
}

/** Ce que voit le client avec son lien */
export interface Review {
  brand: { name: string; logoUrl: string | null; primaryColor: string | null; timezone: string };
  /** L'agence ou le freelance qui envoie le contenu, s'il y en a un */
  agency: { name: string; logoUrl: string | null } | null;
  /** Forfait Agence : sans la mention Pulsar360 */
  whiteLabel: boolean;
  title: string | null;
  scheduledAt: string | null;
  image: string | null;
  versions: { channel: ChannelType; text: string }[];
  decision: "approved" | "returned" | null;
  decidedBy: string | null;
}
