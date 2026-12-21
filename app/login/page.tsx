import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import AuthLayout from "@/components/site/AuthLayout";
import SocialSignIn from "@/components/site/SocialSignIn";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Se connecter" };

export default function LoginPage() {
  return (
    <AuthLayout title="Se connecter">
      <Suspense>
        <LoginForm />
      </Suspense>
      <SocialSignIn />
      <p className="text-soft">
        Pas encore de compte ?{" "}
        <Link href="/register" className="font-semibold text-ink underline underline-offset-3">
          Créer un compte
        </Link>
      </p>
    </AuthLayout>
  );
}
