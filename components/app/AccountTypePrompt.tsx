"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import type { AccountType } from "@/lib/accountTypes";
import { updateProfile } from "@/lib/auth";
import { Field } from "@/components/ui/field";
import AccountTypeSelect from "./AccountTypeSelect";
import { useSession } from "./Session";

/** Pour les comptes créés avant ce choix, ou avec Google et Facebook */
export default function AccountTypePrompt() {
  const { user, setUser } = useSession();
  const [type, setType] = useState<AccountType | null>(null);
  const [saving, setSaving] = useState(false);

  // L'administrateur de la plateforme n'a pas à choisir
  if (user.accountType || user.role === "OWNER") return null;

  async function save() {
    if (!type) return;
    setSaving(true);
    try {
      setUser(await updateProfile({ accountType: type }));
      toast.success("C’est noté");
    } catch (err) {
      toast.error(errorMessage(err, "Votre choix n’a pas pu être enregistré"));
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
      className="flex flex-col gap-5 rounded-2xl border bg-white p-6 sm:p-8">
      <div>
        <h2 id="type-title" className="text-xl">Dites-nous ce que vous faites</h2>
        <p className="mt-1.5 text-soft">Pulsar360 adapte ses écrans et ses mots à votre façon de travailler.</p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="sm:w-[420px]">
          <Field id="accountType" label="Vous êtes…">
            <AccountTypeSelect id="accountType" value={type} onChange={setType} />
          </Field>
        </div>
        <Button className="sm:mt-[30px]" disabled={!type || saving} onClick={save}>
          {saving ? "Enregistrement" : "Enregistrer"}
        </Button>
      </div>
    </motion.section>
  );
}
