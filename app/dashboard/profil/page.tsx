"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import AccountTypePicker from "@/components/app/AccountTypePicker";
import { useSession } from "@/components/app/Session";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { accountType, type AccountType } from "@/lib/accountTypes";
import { errorMessage } from "@/lib/api";
import { updateProfile } from "@/lib/auth";

export default function ProfilePage() {
  const { user, setUser } = useSession();
  const [name, setName] = useState(user.name ?? "");
  const [type, setType] = useState<AccountType | null>(user.accountType);
  const [organization, setOrganization] = useState(user.organization ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const info = accountType(type);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      setUser(
        await updateProfile({
          name: name.trim(),
          accountType: type ?? undefined,
          organization: info?.organization ? organization.trim() : "",
        })
      );
      toast.success("Profil enregistré");
    } catch (err) {
      setError(errorMessage(err, "Le profil n’a pas pu être enregistré. Réessayez."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <h1 className="text-[28px] leading-tight tracking-tight">Mon profil</h1>
      <form onSubmit={onSubmit} className="flex max-w-2xl flex-col gap-6 rounded-2xl border bg-white p-6 sm:p-8">
        <Field id="name" label="Votre nom">
          <Input id="name" autoComplete="name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field id="email" label="E-mail" hint="Il sert à vous connecter et à vous ajouter dans une équipe">
          <Input id="email" value={user.email} readOnly aria-describedby="email-note" className="bg-paper" />
        </Field>
        <AccountTypePicker legend="Vous êtes…" value={type} onChange={setType} columns />
        {info?.organization && (
          <Field id="organization" label={`${info.organization.label} (facultatif)`}>
            <Input
              id="organization"
              autoComplete="organization"
              maxLength={50}
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
            />
          </Field>
        )}
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
        <Button type="submit" className="self-start" disabled={saving}>
          {saving ? "Enregistrement" : "Enregistrer"}
        </Button>
      </form>
    </>
  );
}
