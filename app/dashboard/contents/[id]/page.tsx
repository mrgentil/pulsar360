import type { Metadata } from "next";
import { Suspense } from "react";
import ContentView from "./ContentView";

export const metadata: Metadata = { title: "Contenu" };

export default function ContentPage() {
  return (
    <Suspense>
      <ContentView />
    </Suspense>
  );
}
