"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { errorMessage, isUnauthorized } from "@/lib/api";
import { brandsAPI } from "@/lib/api/brands";
import { getMe, logout, type CurrentUser } from "@/lib/auth";
import type { BrandSummary } from "@/types/brand";

type Session = {
  user: CurrentUser;
  brands: BrandSummary[];
  /** Marque affichée dans le tableau de bord */
  current: BrandSummary | null;
  selectBrand: (id: string) => void;
  /** Recharge les marques et les renvoie */
  reloadBrands: () => Promise<BrandSummary[]>;
  /** Remplace le compte affiché après une modification du profil */
  setUser: (user: CurrentUser) => void;
  signOut: () => void;
};

const SessionContext = createContext<Session | null>(null);
const STORAGE_KEY = "pulsar360.brand";

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession doit être utilisé dans SessionProvider");
  return session;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [brands, setBrands] = useState<BrandSummary[]>([]);
  const [brandId, setBrandId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const signOut = useCallback(() => {
    logout();
    router.replace("/login");
  }, [router]);

  const reloadBrands = useCallback(async () => {
    const mine = await brandsAPI.mine();
    setBrands(mine);
    return mine;
  }, []);

  const load = useCallback(async () => {
    setError("");
    try {
      const [me, mine] = await Promise.all([getMe(), brandsAPI.mine()]);
      if (!me) return signOut();
      setBrands(mine);
      setUser(me);
    } catch (err) {
      if (isUnauthorized(err)) signOut();
      else setError(errorMessage(err, "Votre espace n’a pas pu être chargé."));
    }
  }, [signOut]);

  useEffect(() => {
    try {
      setBrandId(localStorage.getItem(STORAGE_KEY));
    } catch {
      // Stockage bloqué : la première marque sera affichée
    }
    load();
  }, [load]);

  const selectBrand = useCallback((id: string) => {
    setBrandId(id);
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Sans stockage, le choix dure le temps de la visite
    }
  }, []);

  const session = useMemo<Session | null>(
    () =>
      user && {
        user,
        brands,
        current: brands.find((b) => b.id === brandId) ?? brands[0] ?? null,
        selectBrand,
        reloadBrands,
        setUser,
        signOut,
      },
    [user, brands, brandId, selectBrand, reloadBrands, signOut]
  );

  if (error) {
    return (
      <div className="grid min-h-dvh place-items-center bg-paper p-6">
        <div className="flex max-w-md flex-col items-start gap-5">
          <h1 className="text-2xl tracking-tight">Impossible d’ouvrir votre espace</h1>
          <p className="text-soft">{error}</p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={load}>Réessayer</Button>
            <Button variant="outline" onClick={signOut}>Se déconnecter</Button>
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="grid min-h-dvh place-items-center bg-paper text-soft" role="status">
        Ouverture de votre espace
      </div>
    );
  }

  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}
