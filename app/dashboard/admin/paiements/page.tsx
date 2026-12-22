"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useSession } from "@/components/app/Session";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/api";
import { billingAPI, type AdminPayment, type PaymentStatus } from "@/lib/api/billing";
import { OPERATOR_LABEL, planCard, usd } from "@/lib/plans";
import { cn } from "@/lib/utils";

const TABS: { value: PaymentStatus | undefined; label: string }[] = [
  { value: "PENDING", label: "À vérifier" },
  { value: "APPROVED", label: "Validés" },
  { value: "REJECTED", label: "Refusés" },
  { value: undefined, label: "Tous" },
];
const when = (iso: string) =>
  new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Réservé à l'administrateur de la plateforme : vérifier les paiements Mobile Money reçus. */
export default function AdminPaymentsPage() {
  const { user } = useSession();
  const [status, setStatus] = useState<PaymentStatus | undefined>("PENDING");
  const [list, setList] = useState<AdminPayment[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<AdminPayment | null>(null);
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setList(await billingAPI.adminList(status));
    } catch (err) {
      setError(errorMessage(err, "Les paiements n’ont pas pu être chargés."));
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  if (user.role !== "OWNER") return <p className="text-soft">Cette page est réservée à l’administrateur de la plateforme.</p>;

  async function approve(p: AdminPayment) {
    setBusy(p.id);
    try {
      await billingAPI.approve(p.id);
      toast.success(`Forfait ${planCard(p.plan).label} activé pour ${p.user.name || p.user.email}`);
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Le paiement n’a pas pu être validé"));
    } finally {
      setBusy(null);
    }
  }

  async function reject() {
    if (!rejecting) return;
    setBusy(rejecting.id);
    try {
      await billingAPI.reject(rejecting.id, note.trim());
      toast.success("Paiement refusé, le client est prévenu");
      setRejecting(null);
      setNote("");
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Le paiement n’a pas pu être refusé"));
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <div>
        <h1 className="text-[28px] leading-tight tracking-tight">Paiements</h1>
        <p className="mt-1 text-soft">
          Comparez chaque référence avec les SMS de votre opérateur avant de valider : la validation active le forfait.
        </p>
      </div>

      <div role="tablist" aria-label="Statut" className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.label}
            role="tab"
            aria-selected={status === tab.value}
            onClick={() => setStatus(tab.value)}
            className={cn(
              "min-h-10 rounded-full border px-4 text-sm font-semibold transition-colors",
              status === tab.value ? "border-night bg-night text-white" : "bg-white text-soft hover:text-ink"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="text-danger">{error}</p>}
      {!list ? (
        <p role="status" className="text-soft">Chargement</p>
      ) : list.length === 0 ? (
        <p className="rounded-2xl border bg-white p-6 text-soft">
          {status === "PENDING" ? "Aucun paiement à vérifier." : "Aucun paiement."}
        </p>
      ) : (
        <ul className="overflow-hidden rounded-2xl border bg-white">
          <AnimatePresence initial={false}>
            {list.map((p) => (
              <motion.li
                key={p.id}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, height: 0 }}
                className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t px-4 py-4 first:border-t-0 sm:px-6"
              >
                <div className="min-w-0 flex-[1_1_220px]">
                  <p className="truncate font-semibold">{p.user.organization || p.user.name || p.user.email}</p>
                  <p className="truncate text-sm text-soft">{p.user.email}</p>
                </div>
                <div className="flex-[1_1_160px]">
                  <p className="font-medium">
                    {planCard(p.plan).label}, {p.months === 12 ? "1 an" : "1 mois"}
                  </p>
                  <p className="text-sm text-soft">{when(p.createdAt)}</p>
                </div>
                <div className="flex-[1_1_200px]">
                  <p className="font-semibold tabular-nums">
                    {usd(p.amount / 100)} · {OPERATOR_LABEL[p.operator] ?? p.operator}
                  </p>
                  <p className="text-sm text-soft">
                    Réf. <span className="font-mono text-ink">{p.reference}</span> · {p.phone}
                  </p>
                  {p.note && <p className="text-sm text-danger">{p.note}</p>}
                </div>
                {p.status === "PENDING" ? (
                  <div className="flex gap-2">
                    <Button variant="night" disabled={busy === p.id} onClick={() => approve(p)}>
                      Valider
                    </Button>
                    <Button variant="outline" disabled={busy === p.id} onClick={() => setRejecting(p)}>
                      Refuser
                    </Button>
                  </div>
                ) : (
                  <span className="text-sm text-soft">
                    {{ APPROVED: "Validé", REJECTED: "Refusé", CANCELLED: "Annulé par le client", PENDING: "" }[p.status]}
                  </span>
                )}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      <Dialog open={!!rejecting} onOpenChange={(open) => !open && setRejecting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Refuser ce paiement ?</DialogTitle>
            <DialogDescription>Le client reçoit un e-mail avec votre motif et peut déclarer à nouveau.</DialogDescription>
          </DialogHeader>
          <Field id="reject-note" label="Motif (facultatif)">
            <Textarea id="reject-note" rows={3} maxLength={300} placeholder="Référence introuvable chez l’opérateur" value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setRejecting(null)}>Annuler</Button>
            <Button variant="danger" disabled={!!busy} onClick={reject}>Refuser</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
