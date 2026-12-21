"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useSession } from "@/components/app/Session";
import { useBrand } from "@/components/app/useBrand";
import Editor from "@/components/contents/Editor";
import { errorMessage } from "@/lib/api";
import { contentsAPI } from "@/lib/api/contents";
import { isDate } from "@/lib/time";
import type { SaveContentData } from "@/types/content";

export default function NewContent() {
  const router = useRouter();
  const date = useSearchParams().get("date");
  const { current } = useSession();
  const { brand, error } = useBrand(current?.id ?? null);

  async function save(data: SaveContentData, submit: boolean) {
    if (!brand) return;
    let id: string;
    try {
      id = (await contentsAPI.create(brand.id, data)).id;
    } catch (err) {
      toast.error(errorMessage(err, "Le contenu n’a pas pu être enregistré"));
      return;
    }
    // La page du contenu envoie en validation : si l'envoi échoue, le brouillon est déjà à l'abri
    router.replace(`/dashboard/contents/${id}${submit ? "?envoyer=1" : ""}`);
    if (!submit) toast.success("Brouillon enregistré");
  }

  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-6">
      <h1 className="text-[28px] leading-tight tracking-tight">Nouveau contenu{current && ` pour ${current.name}`}</h1>
      {!current && (
        <p className="text-soft">
          Un contenu appartient à une marque.{" "}
          <Link href="/dashboard/brands?nouvelle=1" className="text-ink underline underline-offset-4">Créer une marque</Link>
        </p>
      )}
      {error && <p role="alert" className="text-danger">{error}</p>}
      {current && !brand && !error && <p role="status" className="text-soft">Ouverture de l’éditeur</p>}
      {brand && (
        <div className="rounded-2xl border bg-white p-5 sm:p-8">
          <Editor key={brand.id} brand={brand} initialDate={isDate(date) ? date : ""} onSave={save} />
        </div>
      )}
    </div>
  );
}
