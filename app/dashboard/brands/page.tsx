import type { Metadata } from "next";
import { Suspense } from "react";
import BrandsView from "./BrandsView";

export const metadata: Metadata = { title: "Marques" };

export default function BrandsPage() {
  return (
    <Suspense>
      <BrandsView />
    </Suspense>
  );
}
