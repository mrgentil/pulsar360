"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import type { AccountType } from "@/lib/accountTypes";
import { updateProfile } from "@/lib/auth";
import AccountTypePicker from "./AccountTypePicker";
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
    <section aria-labelledby="type-title" className="flex flex-col gap-5 rounded-2xl border bg-white p-6 sm:p-8">
      <div>
        <h2 id="type-title" className="text-xl">Dites-nous ce que vous faites</h2>
        <p className="mt-1.5 text-soft">Pulsar360 adapte ses écrans et ses mots à votre façon de travailler.</p>
      </div>
      <AccountTypePicker legend="Vous êtes…" value={type} onChange={setType} columns />
      <Button className="self-start" disabled={!type || saving} onClick={save}>
        {saving ? "Enregistrement" : "Enregistrer"}
      </Button>
    </section>
  );
}
