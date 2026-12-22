"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import AccountTypeSelect from "@/components/app/AccountTypeSelect";
import FormAlert from "@/components/form/FormAlert";
import Shake from "@/components/form/Shake";
import { useValidation } from "@/components/form/useValidation";
import { useSession } from "@/components/app/Session";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { accountType, type AccountType } from "@/lib/accountTypes";
import { errorMessage } from "@/lib/api";
import { updateProfile } from "@/lib/auth";
import { maxLength, required } from "@/lib/validation";

export default function ProfilePage() {
  const { user, setUser } = useSession();
  const [name, setName] = useState(user.name ?? "");
  const [type, setType] = useState<AccountType | null>(user.accountType);
  const [organization, setOrganization] = useState(user.organization ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const info = accountType(type);
  const v = useValidation(
    { name, organization },
    { name: [required("Indiquez votre nom"), maxLength(80, "Le nom")], organization: [maxLength(50, "Le nom")] }
  );

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!v.validate(info?.organization ? ["name", "organization"] : ["name"])) return;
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
      <form onSubmit={onSubmit} noValidate className="flex max-w-2xl flex-col gap-6 rounded-2xl border bg-white p-6 sm:p-8">
        <Field id="name" label="Votre nom" error={v.errorOf("name")}>
          <Input {...v.field("name", false)} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field id="email" label="E-mail" hint="Il sert à vous connecter et à vous ajouter dans une équipe">
          <Input id="email" value={user.email} readOnly aria-describedby="email-note" className="bg-paper" />
        </Field>
        <Field id="accountType" label="Vous êtes…">
          <AccountTypeSelect id="accountType" value={type} onChange={setType} />
        </Field>
        {info?.organization && (
          <Field id="organization" label={`${info.organization.label} (facultatif)`} error={v.errorOf("organization")}>
            <Input
              {...v.field("organization", false)}
              autoComplete="organization"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
            />
          </Field>
        )}
        <FormAlert message={error} />
        <Shake trigger={v.attempts} className="self-start">
          <Button type="submit" disabled={saving}>
            {saving ? "Enregistrement" : "Enregistrer"}
          </Button>
        </Shake>
      </form>
    </>
  );
}
