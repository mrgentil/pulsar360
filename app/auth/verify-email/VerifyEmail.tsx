"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import AuthLayout from "@/components/site/AuthLayout";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { verifyEmail } from "@/lib/auth";

type State = { status: "pending" | "done" } | { status: "error"; message: string };

export default function VerifyEmail() {
  const token = useSearchParams().get("token");
  const [state, setState] = useState<State>({ status: "pending" });
  // Le lien ne sert qu'une fois : un seul envoi, même si l'effet est rejoué
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    if (!token) {
      setState({ status: "error", message: "Ouvrez le lien reçu par e-mail en entier." });
      return;
    }
    verifyEmail(token)
      .then(() => setState({ status: "done" }))
      .catch((err) =>
        setState({ status: "error", message: errorMessage(err, "La vérification a échoué. Réessayez.") })
      );
  }, [token]);

  if (state.status === "pending") return <AuthLayout title="Activation en cours" />;

  if (state.status === "error") {
    return (
      <AuthLayout title="Activation impossible" intro={state.message}>
        <Button asChild>
          <Link href="/login">Aller à la connexion</Link>
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Votre compte est activé" intro="Il ne reste plus qu’à vous connecter.">
      <Button asChild>
        <Link href="/login">Se connecter</Link>
      </Button>
    </AuthLayout>
  );
}
