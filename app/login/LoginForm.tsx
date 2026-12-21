"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api";
import { login, safeNext } from "@/lib/auth";

export default function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await login({ email: email.trim(), password });
      router.replace(next);
    } catch (err) {
      setError(errorMessage(err, "La connexion a échoué. Réessayez."));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <Field id="email" label="E-mail">
        <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field id="password" label="Mot de passe" error={error}>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={!!error}
          aria-describedby="password-note"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      <Link href="/forgot-password" className="self-start underline underline-offset-3">
        Mot de passe oublié
      </Link>
      <Button type="submit" disabled={loading}>
        {loading ? "Connexion en cours" : "Se connecter"}
      </Button>
    </form>
  );
}
