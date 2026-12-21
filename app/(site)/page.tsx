import type { CSSProperties } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import Dial from "@/components/Dial";
import { Button } from "@/components/ui/button";
import { DEMO_DESCRIPTION, DEMO_NOW, DEMO_POSTS } from "@/lib/demo";
import { ROLES } from "@/lib/labels";
import { contactEmail } from "@/lib/site";
import { cn } from "@/lib/utils";

const wrap = "mx-auto w-full max-w-[1240px] px-5 sm:px-8";
const h2 = "text-3xl leading-[1.15] tracking-tight md:text-[40px]";

const LEGEND: { label: string; style: CSSProperties }[] = [
  { label: "Publié", style: { background: "#fff" } },
  { label: "Validé", style: { background: "#ff8c04" } },
  { label: "À valider", style: { border: "3px solid #ff8c04" } },
];

const STEPS = [
  { name: "Brouillon", text: "Grâce écrit une fois, puis adapte pour WhatsApp", time: "lun. 9:10" },
  { name: "À valider", text: "Patrick, le client, reçoit un lien sur WhatsApp", time: "lun. 11:42" },
  { name: "Correction", text: "« Le prix est de 45 $, pas 50 »", time: "lun. 11:50" },
  { name: "Validé", text: "Patrick approuve la nouvelle version, sans compte", time: "lun. 12:05" },
  { name: "Publié", text: "Grâce note le départ, toute l’équipe le voit", time: "lun. 18:30" },
];

const PLANS = [
  {
    name: "Gratuit",
    price: "0\u00a0$",
    unit: "par mois",
    items: ["1 marque", "3 canaux", "10 posts par mois", "Liens de validation"],
    cta: "Essayer",
    href: "/register",
  },
  {
    name: "Pro",
    price: "29\u00a0$",
    unit: "par mois",
    items: ["3 marques", "6 canaux", "Posts illimités", "Liens de validation", "Rôles et historique"],
    cta: "Passer en Pro",
    href: "/register",
    main: true,
  },
  {
    name: "Business",
    price: "Sur devis",
    unit: "",
    items: ["Marques illimitées", "Accompagnement au démarrage", "Support prioritaire"],
    cta: contactEmail ? "Nous contacter" : "Créer un compte",
    href: contactEmail ? "/contact" : "/register",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="overflow-hidden bg-night text-white">
        <div className={cn(wrap, "grid items-center gap-12 pb-16 pt-8 lg:grid-cols-[1fr_1.2fr] lg:gap-14 lg:pb-20")}>
          <div className="flex flex-col gap-6">
            <h1 className="text-[clamp(38px,4.6vw,64px)] leading-[1.05] tracking-[-0.03em]">
              Toute la journée de vos marques sur un seul cadran
            </h1>
            <p className="max-w-[480px] text-pretty text-lg text-[#d5e0e7] md:text-[19px]">
              Chaque anneau est un canal, chaque point une publication. Vous voyez ce qui est parti, ce qui part
              bientôt et ce qui attend encore votre accord.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/register">Commencer gratuitement</Link>
              </Button>
              <Button asChild variant="onNight">
                <Link href="#validation">Voir comment ça marche</Link>
              </Button>
            </div>
          </div>
          <div className="mx-auto flex w-full max-w-[640px] flex-col gap-5">
            <Dial posts={DEMO_POSTS} now={DEMO_NOW} place="Kinshasa" onNight description={DEMO_DESCRIPTION} />
            <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-[15px] text-[#d5e0e7]">
              {LEGEND.map((item) => (
                <li key={item.label} className="flex items-center gap-2">
                  <span aria-hidden="true" className="size-3 rounded-full" style={item.style} />
                  {item.label}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="produit" className={cn(wrap, "flex scroll-mt-4 flex-col gap-10 py-20 md:gap-12 md:py-28")}>
        <h2 className={cn(h2, "max-w-[720px]")}>
          Une marque a son ton, ses mots interdits et son équipe. Pulsar360 les garde au même endroit
        </h2>
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="flex flex-col gap-6 rounded-2xl bg-paper p-6 sm:p-8">
            <div className="flex items-center gap-4">
              <span
                aria-hidden="true"
                className="grid size-14 place-items-center rounded-xl bg-[#7a2e3a] text-[22px] font-semibold text-white"
              >
                MK
              </span>
              <div>
                <h3 className="text-[22px] leading-tight">Maison Kanda</h3>
                <p className="text-soft">Prêt-à-porter, Kinshasa (exemple)</p>
              </div>
            </div>
            <dl className="grid grid-cols-[88px_1fr] gap-x-4 gap-y-3.5 sm:grid-cols-[132px_1fr]">
              <dt className="text-muted">Ton</dt>
              <dd>Chaleureux, direct, tutoiement</dd>
              <dt className="text-muted">Appels</dt>
              <dd>Passe en boutique, Écris-nous sur WhatsApp</dd>
              <dt className="text-muted">Interdits</dt>
              <dd>
                <s>gratuit</s>, <s>urgent</s>, <s>pas cher</s>
              </dd>
              <dt className="text-muted">Couleurs</dt>
              <dd className="flex gap-2">
                <span className="h-6 w-10 rounded-md bg-[#7a2e3a]" role="img" aria-label="Bordeaux" />
                <span className="h-6 w-10 rounded-md bg-[#e3b98a]" role="img" aria-label="Sable" />
              </dd>
            </dl>
          </div>
          <div className="flex flex-col gap-5 rounded-2xl border p-6 sm:p-8">
            <h3 className="text-[22px] leading-tight">Chacun son rôle</h3>
            <dl className="flex flex-col gap-4">
              {Object.values(ROLES).map((role) => (
                <div key={role.label}>
                  <dt className="font-semibold">{role.label}</dt>
                  <dd className="text-soft">{role.can}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section id="validation" className="bg-paper">
        <div className={cn(wrap, "grid items-center gap-12 py-20 md:py-28 lg:grid-cols-[1fr_1.2fr] lg:gap-20")}>
          <div className="flex flex-col gap-5">
            <h2 className={h2}>Rien ne part sans accord</h2>
            <p className="max-w-[440px] text-pretty text-lg text-soft">
              Votre client ouvre un lien sur WhatsApp, lit le post et répond en deux gestes. Pas de compte à créer, pas
              de captures d’écran à retrouver, et vous savez toujours qui a dit oui.
            </p>
          </div>
          <div className="rounded-2xl border bg-white px-6 pb-4 pt-6 sm:px-8">
            <h3 className="pb-5 text-lg">Nouvelle collection de fêtes</h3>
            <ol>
              {STEPS.map((step, i) => (
                <li key={step.name} className="grid grid-cols-[14px_1fr_auto] gap-4 border-t py-4">
                  <span
                    aria-hidden="true"
                    className={cn("mt-1.5 size-3.5 rounded-full", i === STEPS.length - 1 ? "bg-orange" : "bg-night")}
                  />
                  <div>
                    <p className="font-semibold">{step.name}</p>
                    <p className="text-soft">{step.text}</p>
                  </div>
                  <p className="pt-0.5 text-sm text-muted">{step.time}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section id="tarifs" className={cn(wrap, "flex scroll-mt-4 flex-col gap-10 py-20 md:py-28")}>
        <h2 className={h2}>Commencez gratuitement, payez quand l’équipe grandit</h2>
        <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr_1fr]">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={cn("flex flex-col gap-6 rounded-2xl p-6 sm:p-8", plan.main ? "bg-night text-white" : "border")}
            >
              <h3 className="text-xl">{plan.name}</h3>
              <p className="text-[44px] font-semibold leading-none tracking-tight">
                {plan.price}
                {plan.unit && <span className="ml-1.5 text-base font-normal tracking-normal">{plan.unit}</span>}
              </p>
              <ul className="flex grow flex-col gap-2.5">
                {plan.items.map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <Check aria-hidden="true" className="size-4 shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <Button asChild variant={plan.main ? "default" : "outline"}>
                <Link href={plan.href}>{plan.cta}</Link>
              </Button>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
