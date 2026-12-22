"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import AuthLayout from "@/components/site/AuthLayout";
import FormAlert from "@/components/form/FormAlert";
import Shake from "@/components/form/Shake";
import { useValidation } from "@/components/form/useValidation";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api";
import { forgotPassword } from "@/lib/auth";
import { email as emailRule, required } from "@/lib/validation";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const v = useValidation({ email }, { email: [required("Indiquez votre adresse e-mail"), emailRule] });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!v.validate()) return;
    setLoading(true);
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
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <Field id="email" label="E-mail" error={v.errorOf("email")}>
          <Input
            {...v.field("email", false)}
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <FormAlert message={error} />
        <Shake trigger={v.attempts} className="flex flex-col">
          <Button type="submit" disabled={loading}>
            {loading ? "Envoi en cours" : "Envoyer le lien"}
          </Button>
        </Shake>
      </form>
      <Link href="/login" className="self-start underline underline-offset-3">
        Retour à la connexion
      </Link>
    </AuthLayout>
  );
}
