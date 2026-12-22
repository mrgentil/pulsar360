"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import AuthLayout from "@/components/site/AuthLayout";
import FormAlert from "@/components/form/FormAlert";
import Shake from "@/components/form/Shake";
import { useValidation } from "@/components/form/useValidation";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api";
import { resetPassword } from "@/lib/auth";
import { PASSWORD_HINT } from "@/lib/password";
import { required, sameAs, strongPassword } from "@/lib/validation";

export default function ResetForm() {
  const token = useSearchParams().get("token");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const v = useValidation(
    { password, confirm },
    {
      password: [required("Choisissez un mot de passe"), strongPassword],
      confirm: [required("Retapez le mot de passe"), sameAs(() => password, "Les deux mots de passe sont différents")],
    }
  );

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!v.validate()) return;
    setLoading(true);
    try {
      await resetPassword(token!, password);
      setDone(true);
    } catch (err) {
      setError(errorMessage(err, "Le mot de passe n’a pas pu être changé. Réessayez."));
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <AuthLayout title="Lien incomplet" intro="Ouvrez le lien reçu par e-mail en entier, ou demandez-en un nouveau.">
        <Button asChild>
          <Link href="/forgot-password">Demander un nouveau lien</Link>
        </Button>
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthLayout title="Mot de passe changé" intro="Vous pouvez vous connecter avec votre nouveau mot de passe.">
        <Button asChild>
          <Link href="/login">Se connecter</Link>
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Nouveau mot de passe">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <Field id="password" label="Nouveau mot de passe" hint={PASSWORD_HINT} error={v.errorOf("password")}>
          <Input
            {...v.field("password")}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Field id="confirm" label="Confirmer le mot de passe" error={v.errorOf("confirm")}>
          <Input
            {...v.field("confirm", false)}
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </Field>
        <FormAlert message={error} />
        <Shake trigger={v.attempts} className="flex flex-col">
          <Button type="submit" disabled={loading}>
            {loading ? "Enregistrement en cours" : "Changer le mot de passe"}
          </Button>
        </Shake>
      </form>
    </AuthLayout>
  );
}
