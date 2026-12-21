import type { Metadata } from "next";
import { Suspense } from "react";
import NewContent from "./NewContent";

export const metadata: Metadata = { title: "Nouveau contenu" };

export default function NewContentPage() {
  return (
    <Suspense>
      <NewContent />
    </Suspense>
  );
}
