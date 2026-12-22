"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import BrandMark from "@/components/app/BrandMark";
import ConfirmDialog from "@/components/app/ConfirmDialog";
import { useSession } from "@/components/app/Session";
import { useBrand } from "@/components/app/useBrand";
import ChannelManagement from "@/components/brands/ChannelManagement";
import MemberManagement from "@/components/brands/MemberManagement";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { errorMessage } from "@/lib/api";
import { brandsAPI } from "@/lib/api/brands";
import { cityOf, LOCALES } from "@/lib/labels";
import { Role, type CreateBrandData } from "@/types/brand";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-4 gap-y-1 border-t py-3.5 sm:grid-cols-[132px_1fr]">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

// Chargé à l'ouverture du formulaire : il pèse plus que le reste de la page
const BrandForm = dynamic(() => import("@/components/brands/BrandForm"), {
  loading: () => <p role="status" className="py-8 text-soft">Ouverture du formulaire</p>,
});

const none = <span className="text-muted">Non défini</span>;

export default function BrandPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, reloadBrands } = useSession();
  const { brand, error, reload } = useBrand(id);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Lien « Compléter » du tableau de bord : ouvre directement la modification
  const manager = brand?.members.some((m) => m.user.id === user.id && (m.role === Role.OWNER || m.role === Role.ADMIN));
  useEffect(() => {
    if (manager && new URLSearchParams(window.location.search).get("modifier") === "1") setEditing(true);
  }, [manager]);

  const refresh = useCallback(async () => {
    await Promise.all([reload(), reloadBrands()]);
  }, [reload, reloadBrands]);

  const back = (
    <Link href="/dashboard/brands" className="inline-flex min-h-11 items-center gap-2 self-start text-soft hover:text-ink">
      <ArrowLeft aria-hidden="true" className="size-[18px]" strokeWidth={1.6} />
      Marques
    </Link>
  );

  if (error) {
    return (
      <>
        {back}
        <h1 className="text-[28px] leading-tight tracking-tight">Marque indisponible</h1>
        <p role="alert" className="text-soft">{error}</p>
      </>
    );
  }
  if (!brand) {
    return (
      <>
        {back}
        <p role="status" className="text-soft">Chargement de la marque</p>
      </>
    );
  }

  const role = brand.members.find((m) => m.user.id === user.id)?.role;
  const canManage = role === Role.OWNER || role === Role.ADMIN;
  const colors = [brand.primaryColor, brand.secondaryColor].filter((c): c is string => !!c);

  async function update(values: CreateBrandData) {
    const data: Partial<CreateBrandData> = { ...values };
    delete data.slug; // refusé par l'API en modification
    try {
      await brandsAPI.update(id, data);
      toast.success("Marque enregistrée");
      setEditing(false);
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err, "La marque n’a pas pu être enregistrée"));
    }
  }

  async function remove() {
    try {
      await brandsAPI.remove(id);
    } catch (err) {
      toast.error(errorMessage(err, "La marque n’a pas pu être supprimée"));
      return;
    }
    toast.success("Marque supprimée");
    router.replace("/dashboard/brands");
    await reloadBrands().catch(() => undefined);
  }

  return (
    <>
      {back}
      <div className="flex flex-wrap items-center gap-4">
        <BrandMark brand={brand} className="size-16 rounded-2xl text-2xl" />
        <div className="min-w-0 flex-[1_1_240px]">
          <h1 className="text-[28px] leading-tight tracking-tight">{brand.name}</h1>
          {brand.description && <p className="max-w-2xl text-soft">{brand.description}</p>}
        </div>
        {canManage && (
          <Button variant="night" onClick={() => setEditing(true)}>
            Modifier
          </Button>
        )}
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border bg-white p-6 pb-2">
          <h2 className="pb-4 text-lg">Identité</h2>
          <dl>
            <Row label="Ton">{brand.tone || none}</Row>
            <Row label="Appels">{brand.ctas.length ? brand.ctas.join(", ") : none}</Row>
            <Row label="Interdits">
              {brand.forbidden.length
                ? brand.forbidden.map((word, i) => (
                    <span key={word}>
                      {i > 0 && ", "}
                      <s>{word}</s>
                    </span>
                  ))
                : none}
            </Row>
            <Row label="Couleurs">
              {colors.length ? (
                <span className="flex flex-wrap gap-4">
                  {colors.map((c, i) => (
                    <span key={i} className="flex items-center gap-2">
                      <span aria-hidden="true" className="h-6 w-10 rounded-md border" style={{ background: c }} />
                      {c.toUpperCase()}
                    </span>
                  ))}
                </span>
              ) : (
                none
              )}
            </Row>
            <Row label="Langue">{LOCALES.find((l) => l.value === brand.locale)?.label ?? brand.locale}</Row>
            <Row label="Fuseau">{cityOf(brand.timezone)}</Row>
          </dl>
        </section>
        <ChannelManagement brand={brand} canManage={canManage} onChange={refresh} />
      </div>

      <MemberManagement brand={brand} canManage={canManage} onChange={refresh} />

      {role === Role.OWNER && (
        <button
          type="button"
          className="min-h-11 self-start text-danger underline underline-offset-4"
          onClick={() => setDeleting(true)}
        >
          Supprimer la marque
        </button>
      )}

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-w-2xl" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>Modifier {brand.name}</DialogTitle>
          </DialogHeader>
          <BrandForm brand={brand} onSubmit={update} onLogoChange={refresh} onCancel={() => setEditing(false)} />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleting}
        title={`Supprimer ${brand.name} ?`}
        text="Ses canaux, ses contenus et ses accès seront supprimés définitivement."
        action="Supprimer la marque"
        onClose={() => setDeleting(false)}
        onConfirm={remove}
      />
    </>
  );
}
