"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { Clock, X } from "lucide-react";
import { toast } from "sonner";
import PayDialog from "@/components/billing/PayDialog";
import ConfirmDialog from "@/components/app/ConfirmDialog";
import Pricing from "@/components/site/Pricing";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import {
  billingAPI,
  type Catalog,
  type MyPlan,
  type Payment,
} from "@/lib/api/billing";
import { OPERATOR_LABEL, planCard, usd, type PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";

const card = "rounded-2xl border bg-white p-6 sm:p-8";
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
const STATUS: Record<Payment["status"], { label: string; className: string }> =
  {
    PENDING: {
      label: "En vérification",
      className: "bg-[#fff1dd] text-orange-ink",
    },
    APPROVED: { label: "Validé", className: "bg-[#e3f3ea] text-[#1d6b43]" },
    REJECTED: { label: "Refusé", className: "bg-danger/10 text-danger" },
    CANCELLED: { label: "Annulé", className: "bg-paper text-soft" },
  };

export default function SubscriptionPage() {
  const [mine, setMine] = useState<MyPlan | null>(null);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState("");
  const [choice, setChoice] = useState<{ plan: PlanId; months: 1 | 12 } | null>(
    null,
  );
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    try {
      const [m, c] = await Promise.all([
        billingAPI.mine(),
        billingAPI.catalog(),
      ]);
      setMine(m);
      setCatalog(c);
    } catch (err) {
      setError(errorMessage(err, "Votre abonnement n’a pas pu être chargé."));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function cancel() {
    if (!mine?.pending) return;
    try {
      await billingAPI.cancel(mine.pending.id);
      toast.success("Paiement annulé");
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Le paiement n’a pas pu être annulé"));
    }
  }

  if (error)
    return (
      <p role="alert" className="text-danger">
        {error}
      </p>
    );
  if (!mine || !catalog)
    return (
      <p role="status" className="text-soft">
        Chargement de votre abonnement
      </p>
    );

  const plan = mine.plan;
  const a = mine.access;
  const paid = a.status === "paid";
  const trialLeft = Math.max(
    0,
    Math.ceil((new Date(a.trialEndsAt).getTime() - Date.now()) / 86_400_000),
  );
  const rejected =
    mine.payments[0]?.status === "REJECTED" ? mine.payments[0] : null;
  const usage = plan.brands ? Math.min(mine.usage.brands / plan.brands, 1) : 0;
  const side = !!mine.pending || !!rejected || mine.payments.length > 0;

  return (
    <>
      <h1 className="text-[28px] leading-tight tracking-tight">Abonnement</h1>

      <div
        className={cn(
          "grid items-start gap-6",
          side ? "lg:grid-cols-[1.2fr_1fr]" : "max-w-3xl",
        )}
      >
        <section
          aria-labelledby="current"
          className={cn(card, "flex flex-col gap-5")}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm text-soft">Votre forfait</p>
              <h2 id="current" className="text-3xl tracking-tight">
                {a.status === "expired"
                  ? "Lecture seule"
                  : a.status === "admin"
                    ? "Accès complet"
                    : plan.label}
              </h2>
            </div>
            {paid && (
              <p className="text-right">
                <span className="text-2xl font-semibold tabular-nums">
                  {usd(plan.monthly / 100)}
                </span>
                <span className="text-soft"> par mois</span>
              </p>
            )}
            {a.status === "trial" && (
              <p className="rounded-full bg-[#fff1dd] px-3 py-1 text-sm font-semibold text-orange-ink">
                {trialLeft} jour{trialLeft > 1 ? "s" : ""} restant
                {trialLeft > 1 ? "s" : ""}
              </p>
            )}
          </div>
          <p
            className={cn(a.status === "expired" ? "text-danger" : "text-soft")}
          >
            {a.status === "admin"
              ? "Votre compte administrateur a tout, sans abonnement : marques, canaux, membres et contenus illimités, page client à vos couleurs."
              : paid
                ? `Actif jusqu’au ${day(mine.until!)}. Pensez à le prolonger avant cette date pour continuer sans interruption.`
                : a.status === "trial"
                  ? `Vous profitez de tout le forfait Pro jusqu’au ${day(a.trialEndsAt)}. Ensuite, votre compte passe en lecture seule jusqu’au choix d’un forfait.`
                  : mine.expired
                    ? `Votre forfait ${planCard(mine.expired).label} est arrivé à son terme. Vos marques et contenus sont conservés : choisissez un forfait pour continuer.`
                    : "Votre essai gratuit est terminé. Vos marques et contenus sont conservés : choisissez un forfait pour continuer."}
          </p>
          {(paid || a.status === "trial") && (
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-sm">
                <span>Marques</span>
                <span className="tabular-nums text-soft">
                  {mine.usage.brands} sur {plan.brands ?? "illimité"}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-line">
                <motion.div
                  className={cn(
                    "h-full rounded-full",
                    usage >= 1 ? "bg-danger" : "bg-orange",
                  )}
                  initial={{ width: 0 }}
                  animate={{ width: `${usage * 100}%` }}
                  transition={{ duration: 0.6, ease: [0.2, 0, 0, 1] }}
                />
              </div>
            </div>
          )}
          {(paid || a.status === "trial") && (
            <ul className="grid gap-x-6 gap-y-1.5 text-sm text-soft sm:grid-cols-2">
              <li>{plan.channels ?? "Illimité"} canaux par marque</li>
              <li>
                {plan.members
                  ? `${plan.members} personnes par marque`
                  : "Équipe illimitée"}
              </li>
              <li>
                {plan.contents
                  ? `${plan.contents} contenus par mois`
                  : "Contenus illimités"}
              </li>
              <li>
                {plan.whiteLabel
                  ? "Page client à vos couleurs"
                  : plan.agencyLogo
                    ? "Votre logo chez le client"
                    : "Mention Pulsar360 chez le client"}
              </li>
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-6">
          {mine.pending && (
            <motion.section
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              aria-labelledby="pending"
              className="flex flex-col gap-3 rounded-2xl border border-orange/40 bg-[#fff8ee] p-6"
            >
              <h2 id="pending" className="flex items-center gap-2 text-lg">
                <Clock
                  aria-hidden="true"
                  className="size-5 text-orange-ink"
                  strokeWidth={1.8}
                />
                Paiement en vérification
              </h2>
              <p className="text-soft">
                Forfait {planCard(mine.pending.plan).label},{" "}
                {usd(mine.pending.amount / 100)} par{" "}
                {OPERATOR_LABEL[mine.pending.operator] ?? mine.pending.operator}
                , référence{" "}
                <strong className="font-semibold text-ink">
                  {mine.pending.reference}
                </strong>
                . Vous recevrez un e-mail dès qu’il est validé, en général dans
                la journée.
              </p>
              <Button
                variant="ghost"
                className="self-start"
                onClick={() => setCancelling(true)}
              >
                <X aria-hidden="true" />
                Annuler ce paiement
              </Button>
            </motion.section>
          )}
          {rejected && !mine.pending && (
            <section
              aria-labelledby="rejected"
              className="flex flex-col gap-2 rounded-2xl border border-danger/30 bg-danger/5 p-6"
            >
              <h2 id="rejected" className="text-lg text-danger">
                Paiement non confirmé
              </h2>
              <p className="text-soft">
                Référence {rejected.reference}.
                {rejected.note ? ` ${rejected.note}.` : ""} Vérifiez le SMS de
                votre opérateur et déclarez-le à nouveau.
              </p>
            </section>
          )}
          {mine.payments.length > 0 && (
            <section
              aria-labelledby="history"
              className={cn(card, "flex flex-col gap-3 p-6 sm:p-6")}
            >
              <h2 id="history" className="text-lg">
                Historique
              </h2>
              <ul>
                {mine.payments.map((p) => (
                  <li
                    key={p.id}
                    className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t py-3"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">
                        {planCard(p.plan).label},{" "}
                        {p.months === 12 ? "1 an" : "1 mois"}
                      </span>
                      <span className="block text-sm text-soft">
                        {day(p.createdAt)} ·{" "}
                        {OPERATOR_LABEL[p.operator] ?? p.operator}
                      </span>
                    </span>
                    <span className="tabular-nums">{usd(p.amount / 100)}</span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-sm font-medium",
                        STATUS[p.status].className,
                      )}
                    >
                      {STATUS[p.status].label}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      {a.status !== "admin" && (
        <section aria-labelledby="plans" className="flex flex-col gap-4">
          <h2 id="plans" className="text-2xl tracking-tight">
            {paid
              ? "Prolonger ou passer au forfait supérieur"
              : a.ended === "plan"
                ? "Réactiver votre forfait"
                : "Choisir un forfait"}
          </h2>
          <Pricing
            current={paid ? plan.id : undefined}
          previous={a.status === "expired" ? a.lastPlan?.id : undefined}
            onChoose={(id, months) => {
              if (mine.pending)
                return toast.error(
                  "Un paiement est déjà en vérification. Attendez la réponse ou annulez-le.",
                );
              setChoice({ plan: id, months });
            }}
          />
        </section>
      )}

      <PayDialog
        choice={choice}
        payment={catalog.payment}
        onClose={() => setChoice(null)}
        onDone={() => {
          setChoice(null);
          load();
        }}
      />
      <ConfirmDialog
        open={cancelling}
        title="Annuler ce paiement ?"
        text="Si vous avez déjà envoyé l’argent, gardez-le en vérification : nous le retrouverons."
        action="Annuler le paiement"
        onConfirm={() => {
          setCancelling(false);
          cancel();
        }}
        onClose={() => setCancelling(false)}
      />
    </>
  );
}
