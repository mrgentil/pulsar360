"use client";

import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "@/lib/api";
import { brandsAPI } from "@/lib/api/brands";
import type { Brand } from "@/types/brand";

/** Détail d'une marque. Ignore les réponses arrivées après un changement de marque. */
export function useBrand(id: string | null) {
  const [brand, setBrand] = useState<Brand | null>(null);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!id) return;
    setBrand(await brandsAPI.get(id));
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setError("");
    brandsAPI
      .get(id)
      .then((data) => active && setBrand(data))
      .catch((err) => active && setError(errorMessage(err, "Cette marque n’a pas pu être chargée.")));
    return () => {
      active = false;
    };
  }, [id]);

  return { brand: brand?.id === id ? brand : null, error, reload };
}
