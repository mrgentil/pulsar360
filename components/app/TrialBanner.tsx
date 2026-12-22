"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Role } from "@/types/brand";
import { cn } from "@/lib/utils";
import { useSession } from "./Session";

const DAY = 86_400_000;

/**
 * Bandeau d'abonnement : jours restants de l'essai, forfait payé qui se termine sous 7 jours,
 * puis lecture seule une fois l'essai ou le forfait terminé, avec de quoi le réactiver.
 */
export default function TrialBanner() {
  const { user, brands } = useSession();
  const pathname = usePathname();
  const a = user.access;
  if (!a || a.status === "admin") return null;
  const paidLeft = a.status === "paid" && a.until ? Math.ceil((new Date(a.until).getTime() - Date.now()) / DAY) : null;
  // Forfait payé : on ne prévient que la dernière semaine
  if (a.status === "paid" && (paidLeft === null || paidLeft > 7)) return null;
  // Un membre qui travaille seulement dans les marques des autres dépend de leur forfait, pas du sien
  const owns = brands.some((b) => b.members[0]?.role === Role.OWNER);
  if (!owns && brands.length > 0) return null;

  const expired = a.status === "expired";
  const paid = a.status === "paid";
  const planEnded = expired && a.ended === "plan";
  const left = paid ? Math.max(0, paidLeft!) : Math.max(0, Math.ceil((new Date(a.trialEndsAt).getTime() - Date.now()) / DAY));
  const soon = !expired && (paid || left <= 3);
  const jours = `${left} jour${left > 1 ? "s" : ""}`;
  const onPlans = pathname === "/dashboard/abonnement";

  return (
    <motion.div
      role={expired ? "alert" : "status"}
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-4 py-3",
        expired ? "border-danger/30 bg-danger/5" : soon ? "border-orange/50 bg-[#fff4e5]" : "bg-white"
      )}
    >
      <p className="min-w-0 flex-1">
        {planEnded ? (
          <>
            <strong className="font-semibold text-danger">Votre forfait {a.lastPlan?.label} est terminé.</strong>{" "}
            <span className="text-soft">Vous êtes en lecture seule : réactivez-le pour créer et envoyer à nouveau.</span>
          </>
        ) : expired ? (
          <>
            <strong className="font-semibold text-danger">Votre essai gratuit est terminé.</strong>{" "}
            <span className="text-soft">Vous êtes en lecture seule : vos marques et contenus sont conservés.</span>
          </>
        ) : paid ? (
          <>
            <strong className="font-semibold">
              {left === 0 ? `Votre forfait ${a.plan.label} se termine aujourd’hui.` : `Votre forfait ${a.plan.label} se termine dans ${jours}.`}
            </strong>{" "}
            <span className="text-soft">Prolongez-le pour continuer sans interruption.</span>
          </>
        ) : (
          <>
            <strong className="font-semibold">Essai gratuit : {jours} restant{left > 1 ? "s" : ""}.</strong>{" "}
            <span className="text-soft">Choisissez un forfait avant la fin pour continuer sans interruption.</span>
          </>
        )}
      </p>
      {!onPlans && (
        <Link
          href="/dashboard/abonnement"
          className={cn(
            "inline-flex min-h-10 items-center rounded-[10px] px-4 font-semibold transition-colors",
            expired || soon ? "bg-orange text-ink hover:bg-orange-dark" : "border hover:bg-paper"
          )}
        >
          {planEnded ? `Réactiver ${a.lastPlan?.label ?? "mon forfait"}` : paid ? "Prolonger" : "Choisir un forfait"}
        </Link>
      )}
    </motion.div>
  );
}
