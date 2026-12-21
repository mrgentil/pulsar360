import type { DialPost } from "@/components/Dial";
import type { ContentStatus, ContentSummary, ContentTarget } from "@/types/content";
import { inZone } from "./time";

export const STATUS: Record<ContentStatus, string> = {
  DRAFT: "Brouillon",
  REVIEW: "À valider",
  APPROVED: "Validé",
  SCHEDULED: "Validé",
  PUBLISHED: "Publié",
  FAILED: "Échec",
};

export const textOf = (content: { body: string }, target: { body: string | null }) => target.body || content.body;

/** Validé, l'heure est passée, et personne n'a encore noté le départ. */
export const isLate = (content: ContentSummary, target: ContentTarget, now = Date.now()) =>
  content.status === "SCHEDULED" && !target.publishedAt && !!content.scheduledAt && Date.parse(content.scheduledAt) <= now;

export function dialPosts(contents: ContentSummary[], timezone: string): DialPost[] {
  return contents
    .filter((c) => c.scheduledAt && c.status !== "DRAFT")
    .flatMap((c) =>
      c.targets.map((t) => ({
        id: t.id,
        channel: t.channel.type,
        hour: inZone(c.scheduledAt!, timezone).hour,
        state: t.publishedAt ? "published" : c.status === "REVIEW" ? "review" : "scheduled",
      }))
    );
}

const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’`]/g, "'");

/** Mots interdits de la marque présents dans le texte, sans tenir compte des accents ni des majuscules. */
export function forbiddenIn(text: string, words: string[]) {
  const haystack = plain(text);
  return words.filter((word) => {
    const needle = plain(word.trim()).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return needle && new RegExp(`(?<![\\p{L}\\p{N}])${needle}(?![\\p{L}\\p{N}])`, "u").test(haystack);
  });
}

const GSM = /^[\n\r A-Za-z0-9@£$¥èéùìòÇØøÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ!"#¤%&'()*+,\-./:;<=>?¡ÄÖÑÜ§¿äöñüà^{}\\[~\]|€]*$/;

/** Nombre de SMS facturés : un accent hors alphabet GSM (ê, ô, ’…) fait passer de 160 à 70 caractères. */
export function smsCount(text: string) {
  if (!text) return 0;
  const simple = GSM.test(text);
  const length = simple ? text.length + (text.match(/[\^{}\\[~\]|€]/g)?.length ?? 0) : text.length;
  const [single, multi] = simple ? [160, 153] : [70, 67];
  return length <= single ? 1 : Math.ceil(length / multi);
}

export const whatsappLink = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
