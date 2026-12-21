import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { contactEmail } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Écrire à l’équipe Pulsar360.",
};

export default function ContactPage() {
  if (!contactEmail) notFound();

  return (
    <section className="mx-auto flex w-full max-w-[1240px] flex-col items-start gap-6 px-5 py-24 sm:px-8 md:py-32">
      <h1 className="text-4xl leading-tight tracking-tight md:text-5xl">Écrivez-nous</h1>
      <p className="max-w-lg text-lg text-soft">
        Dites-nous combien de marques vous gérez et sur quels canaux vous publiez. Cela nous aide à vous répondre
        précisément.
      </p>
      <Button asChild>
        <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
      </Button>
    </section>
  );
}
