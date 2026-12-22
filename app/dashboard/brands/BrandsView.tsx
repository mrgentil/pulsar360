"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import BrandMark from "@/components/app/BrandMark";
import { useSession } from "@/components/app/Session";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api";
import { isPlanLimit, notifyError } from "@/lib/notify";
import { brandsAPI } from "@/lib/api/brands";
import { wordsFor } from "@/lib/accountTypes";
import { ROLES } from "@/lib/labels";
import { plural } from "@/lib/utils";
import type { CreateBrandData } from "@/types/brand";

// Chargé à l'ouverture du formulaire : il pèse plus que le reste de la page
const BrandForm = dynamic(() => import("@/components/brands/BrandForm"), {
  loading: () => <p role="status" className="py-8 text-soft">Ouverture du formulaire</p>,
});

export default function BrandsView() {
  const router = useRouter();
  const wantsNew = useSearchParams().get("nouvelle") === "1";
  const { brands, reloadBrands, selectBrand, user } = useSession();
  const words = wordsFor(user.accountType);
  const feminine = words.one === "marque";
  const [creating, setCreating] = useState(wantsNew);
  const [query, setQuery] = useState("");

  const needle = query.trim().toLowerCase();
  const shown = brands.filter((b) => [b.name, b.slug, b.description].some((v) => v?.toLowerCase().includes(needle)));

  async function create(data: CreateBrandData, logo?: File) {
    let id: string;
    try {
      id = (await brandsAPI.create(data)).id;
    } catch (err) {
      // Limite du forfait : on ferme la fenêtre pour que le bouton « Voir les forfaits » soit cliquable
      if (isPlanLimit(err)) setCreating(false);
      notifyError(err, `${feminine ? "La" : "Le"} ${words.one} n’a pas pu être ${feminine ? "créée" : "créé"}`);
      return;
    }
    if (logo) {
      await brandsAPI.setLogo(id, logo).catch((err) =>
        toast.error(errorMessage(err, "Le logo n’a pas pu être envoyé : ajoutez-le depuis la fiche"))
      );
    }
    await reloadBrands().catch(() => undefined);
    selectBrand(id);
    toast.success(feminine ? "Marque créée" : `${words.one[0].toUpperCase()}${words.one.slice(1)} créé`);
    router.push(`/dashboard/brands/${id}`);
  }

  return (
    <>
      <div className="flex min-h-11 flex-wrap items-center gap-4">
        <h1 className="mr-auto text-[28px] leading-tight tracking-tight">{words.title}</h1>
        <Button onClick={() => setCreating(true)}>
          <Plus aria-hidden="true" />
          {words.add}
        </Button>
      </div>

      {brands.length > 5 && (
        <Input
          type="search"
          aria-label={`Rechercher ${feminine ? "une" : "un"} ${words.one}`}
          placeholder="Rechercher"
          className="max-w-sm"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      )}

      {brands.length === 0 ? (
        <div className="flex flex-col items-start gap-5 rounded-2xl border bg-white p-6 sm:p-8">
          <div>
            <h2 className="text-xl">{feminine ? "Aucune" : "Aucun"} {words.one} pour l’instant</h2>
            <p className="mt-1.5 text-soft">
              {feminine ? "Créez la première" : "Créez le premier"} pour y ranger son ton, ses canaux et son équipe.
            </p>
          </div>
          <Button onClick={() => setCreating(true)}>{words.add}</Button>
        </div>
      ) : shown.length === 0 ? (
        <p className="text-soft">
          {feminine ? "Aucune" : "Aucun"} {words.one} ne correspond à « {query.trim()} »
        </p>
      ) : (
        <ul className="overflow-hidden rounded-2xl border bg-white">
          {shown.map((brand) => (
            <li key={brand.id} className="border-t first:border-t-0">
              <Link
                href={`/dashboard/brands/${brand.id}`}
                className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-4 transition-colors -outline-offset-2 hover:bg-paper sm:px-6"
              >
                <span className="flex min-w-0 flex-[1_1_260px] items-center gap-4">
                  <BrandMark brand={brand} className="size-12 rounded-xl text-lg" />
                  <span className="min-w-0">
                    <span className="block truncate text-lg font-semibold">{brand.name}</span>
                    <span className="block truncate text-soft">{brand.description || brand.tone || brand.slug}</span>
                  </span>
                </span>
                <span className="text-soft sm:w-24">{plural(brand._count.channels, "canal", "canaux")}</span>
                <span className="text-soft sm:w-28">{plural(brand._count.members, "membre")}</span>
                <span className="text-soft sm:w-32">{ROLES[brand.members[0].role].label}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-w-2xl" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{words.dialog}</DialogTitle>
          </DialogHeader>
          <BrandForm
            submitLabel={feminine ? "Créer la marque" : `Créer ${words.one === "client" ? "le client" : "l’espace"}`}
            onSubmit={create}
            onCancel={() => setCreating(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
