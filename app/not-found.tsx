import Link from "next/link";
import AuthLayout from "@/components/site/AuthLayout";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <AuthLayout title="Page introuvable" intro="Cette adresse n’existe pas ou n’existe plus.">
      <Button asChild>
        <Link href="/">Retour à l’accueil</Link>
      </Button>
    </AuthLayout>
  );
}
