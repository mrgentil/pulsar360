"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Search } from "lucide-react";
import Avatar from "@/components/app/Avatar";
import { useSession } from "@/components/app/Session";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { accountType } from "@/lib/accountTypes";
import type { AccountType } from "@/lib/accountTypes";
import { errorMessage } from "@/lib/api";
import { billingAPI, type Subscriber, type SubscriberDetail, type SubscribersSummary } from "@/lib/api/billing";
import { OPERATOR_LABEL, planCard, usd } from "@/lib/plans";
import { cn } from "@/lib/utils";

const FILTERS = [
  { value: "", label: "Tous" },
  { value: "trial", label: "En essai" },
  { value: "paid", label: "Actifs" },
  { value: "soon", label: "Finissent bientôt" },
  { value: "expired", label: "Terminés" },
  { value: "pending", label: "Paiement à vérifier" },
];
const day = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
const money = (cents: number) => usd(cents / 100);
const days = (n: number) => `${n} jour${n > 1 ? "s" : ""}`;

function StatusBadge({ s }: { s: Pick<Subscriber, "status" | "plan" | "endingSoon"> }) {
  const style =
    s.status === "paid"
      ? s.endingSoon
        ? "bg-[#fff1dd] text-orange-ink"
        : "bg-[#e3f3ea] text-[#1d6b43]"
      : s.status === "trial"
        ? s.endingSoon
          ? "bg-[#fff1dd] text-orange-ink"
          : "bg-[#e6eef4] text-night"
        : "bg-danger/10 text-danger";
  const label = s.status === "paid" ? planCard(s.plan).label : s.status === "trial" ? "Essai" : "Terminé";
  return <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-sm font-medium", style)}>{label}</span>;
}

/** Réservé à l'administrateur de la plateforme : qui a pris quoi, ce qui finit, ce qui a été payé. */
export default function SubscribersPage() {
  const { user } = useSession();
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [data, setData] = useState<{ summary: SubscribersSummary; subscribers: Subscriber[] } | null>(null);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [detail, setDetail] = useState<SubscriberDetail | null>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      setData(await billingAPI.subscribers(filter, query));
    } catch (err) {
      setError(errorMessage(err, "Les abonnés n’ont pas pu être chargés."));
    }
  }, [filter, query]);

  // La recherche part 300 ms après la dernière frappe
  useEffect(() => {
    const timer = setTimeout(load, query ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, query]);

  useEffect(() => {
    setDetail(null);
    if (openId) billingAPI.subscriber(openId).then(setDetail).catch(() => setOpenId(null));
  }, [openId]);

  if (user.role !== "OWNER") return <p className="text-soft">Cette page est réservée à l’administrateur de la plateforme.</p>;

  const s = data?.summary;
  const stats = s
    ? [
        { label: "En essai", value: s.trial, hint: `${s.total} compte${s.total > 1 ? "s" : ""} au total`, filter: "trial" },
        {
          label: "Abonnés actifs",
          value: s.paid,
          hint: `Créateur ${s.byPlan.CREATOR} · Pro ${s.byPlan.PRO} · Agence ${s.byPlan.AGENCY}`,
          filter: "paid",
        },
        { label: "Finissent sous 7 jours", value: s.endingSoon, hint: "Essais et forfaits, à relancer", filter: "soon", warn: s.endingSoon > 0 },
        { label: "Terminés", value: s.expired, hint: "En lecture seule", filter: "expired" },
      ]
    : [];

  return (
    <>
      <div>
        <h1 className="text-[28px] leading-tight tracking-tight">Abonnés</h1>
        <p className="mt-1 text-soft">Qui a pris quoi, ce qui finit bientôt et ce qui a été payé.</p>
      </div>

      {s && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat, i) => (
              <motion.button
                key={stat.label}
                type="button"
                onClick={() => setFilter(filter === stat.filter ? "" : stat.filter)}
                aria-pressed={filter === stat.filter}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: i * 0.05 }}
                className={cn(
                  "flex flex-col gap-1 rounded-2xl border bg-white p-5 text-left transition-colors hover:bg-paper",
                  filter === stat.filter && "border-night ring-1 ring-night"
                )}
              >
                <span className="text-sm text-soft">{stat.label}</span>
                <span className={cn("text-[34px] font-semibold leading-tight tabular-nums", stat.warn && "text-orange-ink")}>{stat.value}</span>
                <span className="text-sm text-muted">{stat.hint}</span>
              </motion.button>
            ))}
          </div>
          <div className="grid gap-4 rounded-2xl bg-night p-5 text-white sm:grid-cols-3 sm:p-6">
            {[
              { label: "Revenu ce mois-ci", value: money(s.monthRevenue) },
              { label: "Revenu mensuel récurrent", value: money(s.mrr), hint: "Prix mensuel des forfaits en cours" },
              { label: "Revenu total", value: money(s.totalRevenue) },
            ].map((r) => (
              <div key={r.label}>
                <p className="text-sm text-white/70">{r.label}</p>
                <p className="text-[28px] font-semibold tabular-nums">{r.value}</p>
                {r.hint && <p className="text-xs text-white/60">{r.hint}</p>}
              </div>
            ))}
          </div>
        </>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div role="tablist" aria-label="Filtrer" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              role="tab"
              aria-selected={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={cn(
                "min-h-10 rounded-full border px-4 text-sm font-semibold transition-colors",
                filter === f.value ? "border-night bg-night text-white" : "bg-white text-soft hover:text-ink"
              )}
            >
              {f.label}
              {f.value === "pending" && s?.pending ? ` (${s.pending})` : ""}
            </button>
          ))}
        </div>
        <div className="relative lg:ml-auto lg:w-72">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
          <Input
            type="search"
            aria-label="Rechercher un client"
            placeholder="Nom, e-mail ou agence"
            className="pl-10"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {error && <p role="alert" className="text-danger">{error}</p>}
      {!data ? (
        <p role="status" className="text-soft">Chargement</p>
      ) : data.subscribers.length === 0 ? (
        <p className="rounded-2xl border bg-white p-6 text-soft">Aucun client ne correspond.</p>
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-white">
          <div className="hidden grid-cols-[2fr_1fr_1.2fr_0.6fr_0.9fr_0.9fr] gap-4 border-b bg-paper px-6 py-3 text-sm font-medium text-soft lg:grid">
            <span>Client</span>
            <span>Statut</span>
            <span>Fin</span>
            <span>Marques</span>
            <span>Payé</span>
            <span>Inscrit le</span>
          </div>
          <ul>
            <AnimatePresence initial={false}>
              {data.subscribers.map((r) => (
                <motion.li key={r.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="border-b last:border-b-0">
                  <button
                    type="button"
                    onClick={() => setOpenId(r.id)}
                    className="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-4 text-left transition-colors hover:bg-paper sm:px-6 lg:grid-cols-[2fr_1fr_1.2fr_0.6fr_0.9fr_0.9fr]"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <Avatar user={{ name: r.organization || r.name, email: r.email, avatarUrl: r.avatarUrl }} className="size-9" />
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{r.organization || r.name || r.email}</span>
                        <span className="block truncate text-sm text-soft">
                          {r.email}
                          {r.accountType ? ` · ${accountType(r.accountType as AccountType)?.label ?? ""}` : ""}
                        </span>
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5 justify-self-end lg:justify-self-start">
                      <StatusBadge s={r} />
                      {r.pending && <span className="rounded-full bg-[#fff1dd] px-2 py-0.5 text-xs font-semibold text-orange-ink">Paiement</span>}
                    </span>
                    <span className="text-sm lg:text-base">
                      {r.status === "expired" ? (
                        <span className="text-danger">
                          Depuis le {day(r.endedAt!)}
                          {r.lastPlan ? ` (était ${planCard(r.lastPlan).label})` : ""}
                        </span>
                      ) : r.endsAt ? (
                        <span className={cn(r.endingSoon && "font-semibold text-orange-ink")}>
                          {day(r.endsAt)} · {days(r.daysLeft!)}
                        </span>
                      ) : null}
                    </span>
                    <span className="hidden tabular-nums lg:block">{r.brands}</span>
                    <span className="text-sm tabular-nums text-soft lg:text-base lg:text-ink">
                      <span className="lg:hidden">Payé : </span>
                      {money(r.paidTotal)}
                    </span>
                    <span className="hidden text-soft lg:block">{day(r.createdAt)}</span>
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      )}

      <Dialog open={!!openId} onOpenChange={(open) => !open && setOpenId(null)}>
        <DialogContent className="max-w-2xl">
          {!detail ? (
            <DialogHeader>
              <DialogTitle>Chargement</DialogTitle>
              <DialogDescription>Fiche du client</DialogDescription>
            </DialogHeader>
          ) : (
            <div className="flex flex-col gap-6">
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <Avatar user={{ name: detail.organization || detail.name, email: detail.email, avatarUrl: detail.avatarUrl }} />
                  <div className="min-w-0">
                    <DialogTitle className="truncate">{detail.organization || detail.name || detail.email}</DialogTitle>
                    <DialogDescription className="truncate">
                      {detail.name && detail.organization ? `${detail.name} · ` : ""}
                      {detail.email}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <dl className="grid gap-4 rounded-xl bg-paper p-4 sm:grid-cols-3">
                <div>
                  <dt className="text-sm text-soft">Abonnement</dt>
                  <dd className="font-semibold">
                    {detail.access.status === "paid"
                      ? planCard(detail.access.plan.id).label
                      : detail.access.status === "trial"
                        ? "Essai gratuit"
                        : "Terminé, lecture seule"}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-soft">{detail.access.status === "expired" ? "Essai fini le" : "Jusqu’au"}</dt>
                  <dd className="font-semibold">{day(detail.access.until ?? detail.access.trialEndsAt)}</dd>
                </div>
                <div>
                  <dt className="text-sm text-soft">Client depuis</dt>
                  <dd className="font-semibold">{day(detail.createdAt)}</dd>
                </div>
              </dl>

              <section aria-labelledby="sub-brands" className="flex flex-col gap-2">
                <h3 id="sub-brands" className="font-semibold">Marques ({detail.brands.length})</h3>
                {detail.brands.length === 0 ? (
                  <p className="text-soft">Aucune marque créée.</p>
                ) : (
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {detail.brands.map((b) => (
                      <li key={b.id} className="rounded-lg border px-3 py-2">
                        <p className="truncate font-medium">{b.name}</p>
                        <p className="text-sm text-soft">
                          {b._count.contents} contenu{b._count.contents > 1 ? "s" : ""} · {b._count.members} personne{b._count.members > 1 ? "s" : ""}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section aria-labelledby="sub-payments" className="flex flex-col gap-2">
                <h3 id="sub-payments" className="font-semibold">Paiements ({detail.payments.length})</h3>
                {detail.payments.length === 0 ? (
                  <p className="text-soft">Aucun paiement.</p>
                ) : (
                  <ul>
                    {detail.payments.map((p) => (
                      <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t py-2.5">
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium">
                            {planCard(p.plan).label}, {p.months === 12 ? "1 an" : "1 mois"}
                          </span>
                          <span className="block text-sm text-soft">
                            {day(p.createdAt)} · {OPERATOR_LABEL[p.operator] ?? p.operator} · réf. {p.reference}
                          </span>
                        </span>
                        <span className="tabular-nums">{money(p.amount)}</span>
                        <span className="text-sm text-soft">
                          {{ PENDING: "À vérifier", APPROVED: "Validé", REJECTED: "Refusé", CANCELLED: "Annulé" }[p.status]}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <a href={`mailto:${detail.email}`} className="self-start font-semibold underline underline-offset-4">
                Écrire à ce client
              </a>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
