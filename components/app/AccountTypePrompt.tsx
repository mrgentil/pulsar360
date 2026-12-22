"use client";

import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import FormAlert from "@/components/form/FormAlert";
import Shake from "@/components/form/Shake";
import { useValidation } from "@/components/form/useValidation";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { accountType, type AccountType } from "@/lib/accountTypes";
import { errorMessage } from "@/lib/api";
import { onboarding } from "@/lib/auth";
import { maxLength, required } from "@/lib/validation";
import AccountTypeSelect from "./AccountTypeSelect";
import { useSession } from "./Session";

/** Pour les comptes arrivés sans type : Google, Facebook, anciens comptes. */
export default function AccountTypePrompt() {
  const { user, setUser, reloadBrands, selectBrand } = useSession();
  const [type, setType] = useState<AccountType | null>(null);
  const [organization, setOrganization] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const info = accountType(type);
  const v = useValidation(
    { accountType: type ?? "", organization },
    {
      accountType: [required("Choisissez ce qui vous ressemble le plus")],
      organization: [
        ...(info?.organization?.required ? [required("Indiquez le nom de votre entreprise ou de votre marque")] : []),
        maxLength(50, "Le nom"),
      ],
    }
  );

  // L'administrateur de la plateforme n'a pas à choisir
  if (user.accountType || user.role === "OWNER") return null;

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!v.validate(info?.organization ? ["accountType", "organization"] : ["accountType"])) return;
    setSaving(true);
    try {
      const updated = await onboarding({
        accountType: type!,
        organization: info?.organization ? organization.trim() || undefined : undefined,
      });
      // L'espace créé pour une entreprise ou un créateur s'affiche tout de suite
      const brands = await reloadBrands().catch(() => undefined);
      if (brands?.[0]) selectBrand(brands[0].id);
      setUser(updated);
      toast.success("Votre espace est prêt");
    } catch (err) {
      setError(errorMessage(err, "Votre choix n’a pas pu être enregistré. Réessayez."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
      aria-labelledby="type-title"
      className="flex flex-col gap-5 rounded-2xl border bg-white p-6 sm:p-8"
    >
      <div>
        <h2 id="type-title" className="text-xl">
          Bienvenue{user.name ? `, ${user.name.split(" ")[0]}` : ""}. Dites-nous ce que vous faites
        </h2>
        <p className="mt-1.5 text-soft">Pulsar360 prépare votre espace et adapte ses écrans à votre façon de travailler.</p>
      </div>
      <form onSubmit={save} noValidate className="flex max-w-xl flex-col gap-5">
        <Field id="accountType" label="Vous êtes…" error={v.errorOf("accountType")}>
          <AccountTypeSelect
            id="accountType"
            value={type}
            onChange={setType}
            invalid={!!v.errorOf("accountType")}
            describedBy={v.errorOf("accountType") ? "accountType-note" : undefined}
          />
        </Field>
        <AnimatePresence initial={false}>
          {info?.organization && (
            <motion.div
              key={info.value}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
              className="-m-1 overflow-hidden p-1"
            >
              <Field
                id="organization"
                label={info.organization.required ? info.organization.label : `${info.organization.label} (facultatif)`}
                hint={info.organization.hint}
                error={v.errorOf("organization")}
              >
                <Input
                  {...v.field("organization", !!info.organization.hint)}
                  autoComplete="organization"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                />
              </Field>
            </motion.div>
          )}
        </AnimatePresence>
        <FormAlert message={error} />
        <Shake trigger={v.attempts} className="self-start">
          <Button type="submit" disabled={saving}>
            {saving ? "Préparation de votre espace" : "Continuer"}
          </Button>
        </Shake>
      </form>
    </motion.section>
  );
}
