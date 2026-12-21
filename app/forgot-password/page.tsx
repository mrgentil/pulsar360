"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import AuthLayout from "@/components/site/AuthLayout";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api";
import { forgotPassword } from "@/lib/auth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(errorMessage(err, "Le lien n’a pas pu être envoyé. Réessayez."));
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <AuthLayout
        title="Vérifiez vos e-mails"
        intro="Si un compte existe avec cette adresse, vous allez recevoir un lien valable une heure. Pensez à regarder dans les indésirables."
      >
        <Button asChild>
          <Link href="/login">Retour à la connexion</Link>
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Mot de passe oublié" intro="Indiquez votre adresse, nous vous envoyons un lien pour en choisir un nouveau.">
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field id="email" label="E-mail" error={error}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            aria-describedby="email-note"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Button type="submit" disabled={loading}>
          {loading ? "Envoi en cours" : "Envoyer le lien"}
        </Button>
      </form>
      <Link href="/login" className="self-start underline underline-offset-3">
        Retour à la connexion
      </Link>
    </AuthLayout>
  );
}
