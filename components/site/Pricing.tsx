"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PLAN_CARDS, TRIAL_DAYS, usd, type PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";

/**
 * Les forfaits, au mois ou à l'année (deux mois offerts).
 * Sur le site : l'essai et les trois forfaits, le bouton mène à l'inscription.
 * Dans l'espace connecté (onChoose) : les trois forfaits payants. Avec un forfait en cours,
 * on ne peut que le prolonger ou monter ; les forfaits inférieurs sont déjà inclus.
 */
export default function Pricing({
  current,
  previous,
  onChoose,
}: {
  /** Forfait payé en cours, s'il y en a un */
  current?: PlanId;
  /** Dernier forfait payé, terminé : proposé à la réactivation */
  previous?: PlanId;
  onChoose?: (plan: PlanId, months: 1 | 12) => void;
}) {
  const cards = onChoose ? PLAN_CARDS.filter((p) => p.id !== "FREE") : PLAN_CARDS;
  const currentRank = current ? PLAN_CARDS.findIndex((p) => p.id === current) : -1;
  const [yearly, setYearly] = useState(false);
  const months = yearly ? 12 : 1;

  return (
    <div className="flex flex-col gap-8">
      <div role="radiogroup" aria-label="Durée" className="inline-flex self-start rounded-full border bg-white p-1">
        {[
          { value: false, label: "Au mois" },
          { value: true, label: "À l’année, 2 mois offerts" },
        ].map((option) => (
          <button
            key={option.label}
            type="button"
            role="radio"
            aria-checked={yearly === option.value}
            onClick={() => setYearly(option.value)}
            className={cn(
              "relative min-h-10 rounded-full px-4 text-sm font-semibold transition-colors",
              yearly === option.value ? "text-white" : "text-soft hover:text-ink"
            )}
          >
            {yearly === option.value && (
              <motion.span layoutId="period" className="absolute inset-0 rounded-full bg-night" transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }} />
            )}
            <span className="relative">{option.label}</span>
          </button>
        ))}
      </div>

      <div className={cn("grid gap-5 sm:grid-cols-2", onChoose ? "lg:grid-cols-3" : "xl:grid-cols-4")}>
        {cards.map((plan, i) => {
          const isCurrent = current === plan.id;
          const included = currentRank > 0 && PLAN_CARDS.findIndex((p) => p.id === plan.id) < currentRank;
          const total = yearly ? plan.monthly * 10 : plan.monthly;
          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.35, delay: i * 0.06, ease: [0.2, 0, 0, 1] }}
              className={cn(
                "relative flex flex-col gap-5 rounded-2xl p-6",
                plan.main ? "bg-night text-white" : "border bg-white",
                isCurrent && !plan.main && "border-night ring-1 ring-night"
              )}
            >
              {!current && previous === plan.id && onChoose && (
                <span className={cn("absolute -top-3 right-6 rounded-full px-3 py-1 text-xs font-semibold", plan.main ? "bg-white text-night" : "bg-night text-white")}>
                  Votre ancien forfait
                </span>
              )}
              {isCurrent && onChoose && (
                <span className={cn("absolute -top-3 right-6 rounded-full px-3 py-1 text-xs font-semibold", plan.main ? "bg-white text-night" : "bg-night text-white")}>
                  Votre forfait
                </span>
              )}
              {plan.main && (
                <span className="absolute -top-3 left-6 rounded-full bg-orange px-3 py-1 text-xs font-semibold text-ink">
                  Recommandé
                </span>
              )}
              <div>
                <h3 className="text-xl">{plan.label}</h3>
                <p className={cn("text-sm", plan.main ? "text-white/75" : "text-soft")}>{plan.forWho}</p>
              </div>
              <p className="flex items-baseline gap-1.5">
                <span className="text-[40px] font-semibold leading-none tracking-tight tabular-nums">{usd(total)}</span>
                <span className={cn("text-sm", plan.main ? "text-white/75" : "text-soft")}>
                  {plan.monthly === 0 ? `pendant ${TRIAL_DAYS} jours` : yearly ? "par an" : "par mois"}
                </span>
              </p>
              <ul className="flex grow flex-col gap-2.5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <Check aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0", plan.main ? "text-orange" : "text-night")} />
                    {feature}
                  </li>
                ))}
              </ul>
              {onChoose ? (
                included ? (
                  <Button variant="outline" disabled>
                    Inclus dans votre forfait
                  </Button>
                ) : (
                  <Button variant={plan.main ? "default" : "outline"} onClick={() => onChoose(plan.id, months)}>
                    {isCurrent
                      ? `Prolonger ${plan.label}`
                      : current
                        ? `Passer à ${plan.label}`
                        : previous === plan.id
                          ? `Réactiver ${plan.label}`
                          : `Choisir ${plan.label}`}
                  </Button>
                )
              ) : (
                <Button asChild variant={plan.main ? "default" : "outline"}>
                  <Link href="/register">{plan.id === "FREE" ? "Essayer gratuitement" : `Choisir ${plan.label}`}</Link>
                </Button>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
