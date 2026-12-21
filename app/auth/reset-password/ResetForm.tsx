"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import AuthLayout from "@/components/site/AuthLayout";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api";
import { resetPassword } from "@/lib/auth";
import { isStrongPassword, PASSWORD_HINT } from "@/lib/password";

export default function ResetForm() {
  const token = useSearchParams().get("token");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [weak, setWeak] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!isStrongPassword(password)) return setWeak(true);
    if (password !== confirm) return setError("Les deux mots de passe sont différents");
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
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field id="password" label="Nouveau mot de passe" hint={PASSWORD_HINT} error={weak ? PASSWORD_HINT : undefined}>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            aria-invalid={weak}
            aria-describedby="password-note"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setWeak(false);
            }}
          />
        </Field>
        <Field id="confirm" label="Confirmer le mot de passe" error={error}>
          <Input
            id="confirm"
            type="password"
            autoComplete="new-password"
            required
            aria-describedby="confirm-note"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </Field>
        <Button type="submit" disabled={loading}>
          {loading ? "Enregistrement en cours" : "Changer le mot de passe"}
        </Button>
      </form>
    </AuthLayout>
  );
}
