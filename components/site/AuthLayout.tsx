import type { ReactNode } from "react";
import Link from "next/link";
import Dial from "@/components/Dial";
import Logo from "@/components/Logo";
import Rise from "@/components/Rise";
import { DEMO_DESCRIPTION, DEMO_NOW, DEMO_POSTS } from "@/lib/demo";

export default function AuthLayout({
  title,
  eyebrow,
  intro,
  children,
}: {
  title: string;
  /** Au-dessus du titre, par exemple la progression */
  eyebrow?: ReactNode;
  intro?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.3fr]">
      <main className="flex flex-col gap-8 px-5 py-8 sm:px-8 sm:py-10">
        <Link href="/" aria-label="Pulsar360, retour à l’accueil" className="self-start">
          <Logo />
        </Link>
        <Rise className="m-auto flex w-full max-w-[400px] flex-col gap-5 pb-10">
          {eyebrow}
          <h1 className="text-4xl leading-[1.15] tracking-tight">{title}</h1>
          {intro && <p className="text-soft">{intro}</p>}
          {children}
        </Rise>
      </main>
      <div className="relative hidden overflow-hidden bg-night lg:block">
        <div className="absolute left-[8%] top-1/2 w-[130%] -translate-y-1/2">
          <Dial posts={DEMO_POSTS} now={DEMO_NOW} place="Kinshasa" onNight description={DEMO_DESCRIPTION} />
        </div>
      </div>
    </div>
  );
}
