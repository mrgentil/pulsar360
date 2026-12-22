"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import FormAlert from "@/components/form/FormAlert";
import Shake from "@/components/form/Shake";
import { useValidation } from "@/components/form/useValidation";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api";
import { login, safeNext } from "@/lib/auth";
import { email as emailRule, required } from "@/lib/validation";

export default function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const v = useValidation(
    { email, password },
    { email: [required("Indiquez votre adresse e-mail"), emailRule], password: [required("Indiquez votre mot de passe")] }
  );

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!v.validate()) return;
    setLoading(true);
    try {
      await login({ email: email.trim(), password });
      router.replace(next);
    } catch (err) {
      setError(errorMessage(err, "La connexion a échoué. Réessayez."));
      setLoading(false);
    }
  }

  return (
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
      <Field id="password" label="Mot de passe" error={v.errorOf("password")}>
        <Input
          {...v.field("password", false)}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      <Link href="/forgot-password" className="self-start underline underline-offset-3">
        Mot de passe oublié
      </Link>
      <FormAlert message={error} />
      <Shake trigger={v.attempts} className="flex flex-col">
        <Button type="submit" disabled={loading}>
          {loading ? "Connexion en cours" : "Se connecter"}
        </Button>
      </Shake>
    </form>
  );
}
