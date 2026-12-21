"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import AuthLayout from "@/components/site/AuthLayout";
import SocialSignIn from "@/components/site/SocialSignIn";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api";
import { register, resend } from "@/lib/auth";
import { isStrongPassword, PASSWORD_HINT } from "@/lib/password";

export default function RegisterForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [weak, setWeak] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!isStrongPassword(password)) return setWeak(true);
    setLoading(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      setSentTo(email.trim());
    } catch (err) {
      setError(errorMessage(err, "Le compte n’a pas pu être créé. Réessayez."));
    } finally {
      setLoading(false);
    }
  }

  async function onResend() {
    try {
      await resend(sentTo);
      toast.success("Un nouveau lien vient de partir");
    } catch (err) {
      toast.error(errorMessage(err, "L’e-mail n’a pas pu être renvoyé"));
    }
  }

  if (sentTo) {
    return (
      <AuthLayout
        title="Vérifiez vos e-mails"
        intro={
          <>
            Un lien d’activation est parti vers <strong className="font-semibold text-ink">{sentTo}</strong>. Il est
            valable 30 minutes. Pensez à regarder dans les indésirables.
          </>
        }
      >
        <Button asChild>
          <Link href="/login">Aller à la connexion</Link>
        </Button>
        <Button variant="outline" onClick={onResend}>
          Renvoyer le lien
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Créer un compte">
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field id="name" label="Nom">
          <Input id="name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field id="email" label="E-mail">
          <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field id="password" label="Mot de passe" hint={PASSWORD_HINT} error={weak ? PASSWORD_HINT : undefined}>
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
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
        <Button type="submit" disabled={loading}>
          {loading ? "Création en cours" : "Créer mon compte"}
        </Button>
      </form>
      <SocialSignIn />
      <p className="text-soft">
        Déjà un compte ?{" "}
        <Link href="/login" className="font-semibold text-ink underline underline-offset-3">
          Se connecter
        </Link>
      </p>
    </AuthLayout>
  );
}
