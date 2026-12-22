"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Role, type BrandSummary } from "@/types/brand";
import { useSession } from "./Session";

const HIDDEN = "pulsar360.setup.hidden.";

/** Ce qu'il reste à remplir pour que l'espace soit complet. Disparaît à 100 %. */
export default function SetupChecklist({ brand }: { brand: BrandSummary }) {
  const { user, reloadBrands } = useSession();
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    try {
      setHidden(localStorage.getItem(HIDDEN + brand.id) === "1");
    } catch {
      setHidden(false);
    }
  }, [brand.id]);

  // Les canaux et l'équipe ajoutés ailleurs comptent dès le retour ici
  useEffect(() => {
    reloadBrands().catch(() => undefined);
  }, [reloadBrands]);

  const role = brand.members[0]?.role;
  if (role !== Role.OWNER && role !== Role.ADMIN) return null;
  // En lecture seule, le bandeau d'essai suffit
  if (user.access?.status === "expired") return null;

  const type = user.accountType;
  const edit = `/dashboard/brands/${brand.id}?modifier=1`;
  const steps = [
    { done: !!brand.logoUrl, label: `Ajoutez le logo de ${brand.name}`, href: edit },
    { done: !!brand.primaryColor, label: "Choisissez ses couleurs", href: edit },
    { done: !!brand.tone, label: "Décrivez son ton, pour des textes qui lui ressemblent", href: edit },
    { done: brand._count.channels > 0, label: "Ajoutez ses canaux : Instagram, WhatsApp…", href: `/dashboard/brands/${brand.id}#canaux` },
    ...(type === "AGENCY" || type === "BRAND" || !type
      ? [{ done: brand._count.members > 1, label: "Invitez votre équipe", href: `/dashboard/brands/${brand.id}#equipe` }]
      : []),
    ...(type === "AGENCY" || type === "FREELANCE"
      ? [{ done: !!user.organizationLogoUrl, label: "Ajoutez votre logo d’agence", href: "/dashboard/profil" }]
      : []),
    ...(type === "CREATOR" ? [{ done: !!user.bio, label: "Présentez-vous et ajoutez vos réseaux", href: "/dashboard/profil" }] : []),
    { done: !!user.avatarUrl, label: "Ajoutez votre photo", href: "/dashboard/profil" },
  ];
  const done = steps.filter((s) => s.done).length;
  const complete = done === steps.length;

  function hide() {
    setHidden(true);
    try {
      localStorage.setItem(HIDDEN + brand.id, "1");
    } catch {
      // Masqué pour cette visite seulement
    }
  }

  return (
    <AnimatePresence initial={false}>
      {!hidden && !complete && (
        <motion.section
          key="setup"
          aria-labelledby="setup-title"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, height: 0, marginTop: -24 }}
          transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
          className="overflow-hidden rounded-2xl border bg-white"
        >
          <div className="flex flex-wrap items-start gap-4 p-5 sm:p-6">
            <div className="min-w-0 flex-1">
              <h2 id="setup-title" className="text-lg">Complétez votre espace</h2>
              <p className="mt-1 text-soft">
                {done} sur {steps.length} fait{done > 1 ? "s" : ""}. Un espace complet donne des contenus plus justes et
                rassure vos clients.
              </p>
            </div>
            <Button variant="ghost" size="icon" aria-label="Masquer cette liste" onClick={hide}>
              <X aria-hidden="true" />
            </Button>
          </div>
          <div
            role="progressbar"
            aria-label="Espace complété"
            aria-valuemin={0}
            aria-valuemax={steps.length}
            aria-valuenow={done}
            className="mx-5 h-2 overflow-hidden rounded-full bg-line sm:mx-6"
          >
            <motion.div
              className="h-full rounded-full bg-orange"
              initial={{ width: 0 }}
              animate={{ width: `${(done / steps.length) * 100}%` }}
              transition={{ duration: 0.6, ease: [0.2, 0, 0, 1] }}
            />
          </div>
          <ul className="mt-4 grid border-t sm:grid-cols-2">
            {steps.map((step, i) => (
              <motion.li
                key={step.label}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: 0.04 * i }}
                className="border-b sm:odd:border-r"
              >
                {step.done ? (
                  <span className="flex min-h-13 items-center gap-3 px-5 text-muted sm:px-6">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-orange text-ink">
                      <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
                    </span>
                    <span className="line-through decoration-line">{step.label}</span>
                    <span className="sr-only">, fait</span>
                  </span>
                ) : (
                  <Link
                    href={step.href}
                    className={cn("group flex min-h-13 items-center gap-3 px-5 transition-colors hover:bg-paper sm:px-6")}
                  >
                    <span aria-hidden="true" className="size-6 shrink-0 rounded-full border-2 border-control/60" />
                    <span className="min-w-0 flex-1 font-medium">{step.label}</span>
                    <ChevronRight
                      aria-hidden="true"
                      className="size-[18px] shrink-0 text-muted transition-transform group-hover:translate-x-0.5"
                    />
                  </Link>
                )}
              </motion.li>
            ))}
          </ul>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
