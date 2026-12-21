import type { Metadata } from "next";
import { Suspense } from "react";
import VerifyEmail from "./VerifyEmail";

export const metadata: Metadata = { title: "Activation du compte" };

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmail />
    </Suspense>
  );
}
