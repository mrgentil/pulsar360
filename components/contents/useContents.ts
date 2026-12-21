"use client";

import { useEffect, useState } from "react";
import { errorMessage } from "@/lib/api";
import { contentsAPI } from "@/lib/api/contents";
import type { ContentSummary } from "@/types/content";

/** Contenus d'une marque, sur une période ou en entier. null pendant le chargement. */
export function useContents(brandId: string | undefined, from?: string, to?: string) {
  const key = [brandId, from, to].join("|");
  const [state, setState] = useState<{ key: string; contents: ContentSummary[]; error: string } | null>(null);

  useEffect(() => {
    if (!brandId) return;
    let active = true;
    const load = () =>
      contentsAPI
        .list(brandId, from && to ? { from, to } : undefined)
        .then((contents) => active && setState({ key, contents, error: "" }))
        .catch(
          (err) => active && setState({ key, contents: [], error: errorMessage(err, "Les contenus n’ont pas pu être chargés.") })
        );
    load();
    // Le client a pu répondre pendant qu'on était dans WhatsApp
    const onFocus = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [brandId, from, to, key]);

  const current = state?.key === key ? state : null;
  return { contents: current?.error ? null : (current?.contents ?? null), error: current?.error ?? "" };
}
