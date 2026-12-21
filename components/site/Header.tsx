"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Logo from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { getAuthToken } from "@/lib/api";
import { contactEmail } from "@/lib/site";

const link = "py-2.5 hover:underline underline-offset-4";

export default function Header() {
  const [connected, setConnected] = useState(false);
  useEffect(() => setConnected(getAuthToken() !== null), []);

  return (
    <header className="bg-night text-white">
      <nav
        aria-label="Principal"
        className="mx-auto flex w-full max-w-[1240px] flex-wrap items-center gap-x-8 gap-y-2 px-5 py-5 sm:px-8"
      >
        <Link href="/" className="mr-auto">
          <Logo onNight />
        </Link>
        <div className="order-last flex w-full gap-x-6 md:order-none md:w-auto md:gap-x-8">
          <Link href="/#produit" className={link}>Produit</Link>
          <Link href="/#validation" className={link}>Validation</Link>
          <Link href="/#tarifs" className={link}>Tarifs</Link>
          {contactEmail && <Link href="/contact" className={link}>Contact</Link>}
        </div>
        {connected ? (
          <Button asChild variant="onNight">
            <Link href="/dashboard">Tableau de bord</Link>
          </Button>
        ) : (
          <>
            <Link href="/login" className={link}>Se connecter</Link>
            <Button asChild variant="onNight" className="hidden sm:inline-flex">
              <Link href="/register">Créer un compte</Link>
            </Button>
          </>
        )}
      </nav>
    </header>
  );
}
