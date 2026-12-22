import { apiBaseURL } from "./api";

/** Les images rangées par l'API ont une adresse relative (/media/…) ; les autres sont complètes. */
export const imageURL = (url: string | null | undefined) =>
  !url ? null : url.startsWith("/media/") ? `${apiBaseURL}${url}` : url;

export const MAX_IMAGE_MB = 5;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Vérification avant envoi ; l'API refait la sienne en lisant le fichier. */
export function imageProblem(file: File) {
  if (!TYPES.includes(file.type)) return "Format non accepté : choisissez une image JPG, PNG ou WebP";
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `Image trop lourde : ${MAX_IMAGE_MB} Mo au plus`;
  return undefined;
}
