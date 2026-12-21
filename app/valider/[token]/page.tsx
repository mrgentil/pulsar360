import type { Metadata } from "next";
import ReviewView from "./ReviewView";

// Lien privé : ni moteur de recherche, ni adresse transmise aux sites ouverts ensuite.
// Le titre reste neutre, car WhatsApp l'affiche dans l'aperçu du lien.
export const metadata: Metadata = {
  title: { absolute: "Un contenu à valider" },
  description: "Ouvrez pour lire, puis approuver ou demander une correction.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
  openGraph: { title: "Un contenu à valider", description: "Lire, puis approuver ou demander une correction." },
};

export default async function ReviewPage({ params }: { params: Promise<{ token: string }> }) {
  return <ReviewView token={(await params).token} />;
}
