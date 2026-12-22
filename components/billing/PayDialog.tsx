"use client";

import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import CopyButton from "@/components/contents/CopyButton";
import FormAlert from "@/components/form/FormAlert";
import Shake from "@/components/form/Shake";
import { useValidation } from "@/components/form/useValidation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api";
import { billingAPI, type Catalog } from "@/lib/api/billing";
import { planCard, usd, type PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { required, type Rule } from "@/lib/validation";

const phoneRule: Rule = (v) =>
  !v.trim() || /^\+?\d{9,15}$/.test(v.replace(/[\s.-]/g, "")) ? undefined : "Numéro incomplet, par exemple 0812345678";
const referenceRule: Rule = (v) =>
  !v.trim() || /^[A-Za-z0-9.\-]{4,40}$/.test(v.trim())
    ? undefined
    : "Recopiez la référence du SMS : lettres et chiffres, sans espace";

/** Payer un forfait par Mobile Money puis déclarer la référence de la transaction. */
export default function PayDialog({
  choice,
  payment,
  onClose,
  onDone,
}: {
  choice: { plan: PlanId; months: 1 | 12 } | null;
  payment: Catalog["payment"];
  onClose: () => void;
  onDone: () => void;
}) {
  const [operator, setOperator] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const v = useValidation(
    { phone, reference },
    {
      phone: [required("Indiquez le numéro qui a payé"), phoneRule],
      reference: [required("Indiquez la référence reçue par SMS"), referenceRule],
    }
  );

  const plan = choice && planCard(choice.plan);
  const amount = plan ? plan.monthly * (choice!.months === 12 ? 10 : 1) : 0;
  const account = payment?.accounts.find((a) => a.id === operator) ?? null;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!account) return setError("Choisissez votre opérateur");
    if (!v.validate()) return;
    setBusy(true);
    try {
      await billingAPI.declare({ plan: choice!.plan, months: choice!.months, operator: account.id, phone, reference });
      toast.success("Paiement envoyé pour vérification");
      setPhone("");
      setReference("");
      setOperator(null);
      v.reset();
      onDone();
    } catch (err) {
      setError(errorMessage(err, "Le paiement n’a pas pu être envoyé. Réessayez."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={!!choice} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            Forfait {plan?.label}, {usd(amount)} {choice?.months === 12 ? "pour un an" : "pour un mois"}
          </DialogTitle>
          <DialogDescription>
            {payment
              ? "Envoyez le montant par Mobile Money, puis indiquez la référence reçue par SMS. Votre forfait est activé dès la vérification."
              : "Le paiement par Mobile Money n’est pas encore ouvert. Revenez bientôt ou contactez-nous."}
          </DialogDescription>
        </DialogHeader>

        {payment && (
          <form onSubmit={submit} noValidate className="flex flex-col gap-5">
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 font-medium">1. Choisissez votre opérateur</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {payment.accounts.map((a) => (
                  <label
                    key={a.id}
                    className={cn(
                      "flex min-h-12 cursor-pointer items-center justify-center rounded-[10px] border px-3 text-center font-semibold transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-orange",
                      operator === a.id ? "border-night bg-night text-white" : "border-control/50 hover:bg-paper"
                    )}
                  >
                    <input type="radio" name="operator" value={a.id} className="sr-only" checked={operator === a.id} onChange={() => setOperator(a.id)} />
                    {a.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <AnimatePresence initial={false}>
              {account && (
                <motion.div
                  key={account.id}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
                  className="overflow-hidden"
                >
                  <div className="flex flex-col gap-3 rounded-xl bg-paper p-4">
                    <p className="font-medium">2. Envoyez {usd(amount)} par {account.label}</p>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-2xl font-semibold tracking-tight tabular-nums">{account.number}</p>
                        <p className="text-sm text-soft">Au nom de {payment.beneficiary}</p>
                      </div>
                      <CopyButton text={account.number} label="Copier le numéro" />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex flex-col gap-4">
              <p className="font-medium">3. Indiquez votre paiement</p>
              <Field id="phone" label="Numéro qui a payé" error={v.errorOf("phone")}>
                <Input {...v.field("phone", false)} type="tel" inputMode="tel" autoComplete="tel" placeholder="0812345678" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </Field>
              <Field id="reference" label="Référence de la transaction" hint="Le code reçu par SMS après l’envoi" error={v.errorOf("reference")}>
                <Input {...v.field("reference")} autoCapitalize="characters" autoComplete="off" value={reference} onChange={(e) => setReference(e.target.value)} />
              </Field>
            </div>

            <FormAlert message={error} />
            <Shake trigger={v.attempts} className="flex flex-wrap justify-end gap-3">
              <Button type="button" variant="outline" onClick={onClose}>
                Annuler
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? "Envoi en cours" : "J’ai payé"}
              </Button>
            </Shake>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
