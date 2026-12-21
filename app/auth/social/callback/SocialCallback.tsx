"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AuthLayout from "@/components/site/AuthLayout";
import { Button } from "@/components/ui/button";
import { saveToken } from "@/lib/auth";

export default function SocialCallback() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // Le jeton arrive après le # : il ne passe par aucun serveur
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (!token) return setFailed(true);
    window.history.replaceState(null, "", window.location.pathname);
    saveToken(token);
    router.replace("/dashboard");
  }, [router]);

  if (!failed) return <AuthLayout title="Connexion en cours" />;

  return (
    <AuthLayout title="Connexion impossible" intro="Le service de connexion n’a pas répondu comme prévu.">
      <Button asChild>
        <Link href="/login">Réessayer</Link>
      </Button>
    </AuthLayout>
  );
}
