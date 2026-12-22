"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import Dial from "@/components/Dial";
import AccountTypePrompt from "@/components/app/AccountTypePrompt";
import SetupChecklist from "@/components/app/SetupChecklist";
import { useSession } from "@/components/app/Session";
import { useBrand } from "@/components/app/useBrand";
import { useNow } from "@/components/app/useNow";
import ContentRow from "@/components/contents/ContentRow";
import Status from "@/components/contents/Status";
import { useContents } from "@/components/contents/useContents";
import { Button } from "@/components/ui/button";
import { dialPosts, isLate } from "@/lib/contents";
import { channelLabel, CHANNELS, cityOf } from "@/lib/labels";
import { formatDay, inZone } from "@/lib/time";
import { wordsFor } from "@/lib/accountTypes";
import { cn, plural } from "@/lib/utils";
import { Role, type BrandSummary } from "@/types/brand";

const card = "rounded-2xl border bg-white";

export default function DashboardPage() {
  const { current } = useSession();
  return (
    <>
      <AccountTypePrompt />
      {current && <SetupChecklist brand={current} />}
      {current ? <BrandDay summary={current} /> : <NoBrand />}
    </>
  );
}

function NoBrand() {
  const { hour } = useNow("Africa/Kinshasa");
  const { user } = useSession();
  const words = wordsFor(user.accountType);
  const member = user.accountType === "MEMBER";
  const clients = words.one === "client";
  return (
    <section className={cn(card, "grid items-center gap-8 p-6 sm:p-8 lg:grid-cols-[1.2fr_1fr] lg:gap-12")}>
      <Dial
        posts={[]}
        now={hour}
        place="Kinshasa"
        dimmed={CHANNELS.map((c) => c.type)}
        description="Cadran vide : aucune marque pour l’instant."
        className="mx-auto max-w-[520px]"
      />
      <div className="flex flex-col items-start gap-5">
        {member ? (
          <>
            <h1 className="text-[28px] leading-tight tracking-tight">Vous n’êtes encore dans aucune équipe</h1>
            <p className="max-w-md text-soft">
              Donnez votre adresse <strong className="font-semibold text-ink">{user.email}</strong> à votre responsable.
              Il vous ajoutera depuis la page Équipe de sa marque, puis ses contenus apparaîtront ici.
            </p>
            <Button asChild variant="outline">
              <Link href="/dashboard/brands?nouvelle=1">Créer plutôt ma propre marque</Link>
            </Button>
          </>
        ) : (
          <>
            <h1 className="text-[28px] leading-tight tracking-tight">
              {clients ? "Ajoutez votre premier client" : `Commencez par créer ${words.one === "espace" ? "votre espace" : "une marque"}`}
            </h1>
            <p className="max-w-md text-soft">
              {clients
                ? "Son ton, ses couleurs, ses canaux et son équipe y seront rangés. Il validera ses contenus avec un lien, sans créer de compte."
                : "Son ton, ses couleurs, ses canaux et son équipe y seront rangés. Son cadran apparaîtra ici."}
            </p>
            <Button asChild>
              <Link href="/dashboard/brands?nouvelle=1">{clients ? "Ajouter un client" : words.one === "espace" ? "Créer mon espace" : "Créer une marque"}</Link>
            </Button>
          </>
        )}
      </div>
    </section>
  );
}

function BrandDay({ summary }: { summary: BrandSummary }) {
  const { brand, error: brandError } = useBrand(summary.id);
  const { contents, error: contentsError } = useContents(summary.id);
  const { hour, date, day } = useNow(summary.timezone);
  const zone = summary.timezone;
  const canWrite = summary.members[0].role !== Role.VIEWER;
  const error = brandError || contentsError;

  const today = (contents ?? []).filter((c) => c.scheduledAt && inZone(c.scheduledAt, zone).date === date);
  const posts = dialPosts(today, zone);
  const done = posts.filter((p) => p.state === "published").length;
  const waiting = (contents ?? []).filter((c) => c.status === "REVIEW");

  // Ce qui reste à faire aujourd'hui, et ce qui aurait déjà dû partir, même un autre jour
  const next = (contents ?? [])
    .filter((c) => (c.status === "SCHEDULED" || c.status === "REVIEW") && c.scheduledAt)
    .flatMap((content) => content.targets.filter((t) => !t.publishedAt).map((target) => ({ content, target })))
    .filter(({ content, target }) => isLate(content, target) || inZone(content.scheduledAt!, zone).date === date)
    .sort((a, b) => a.content.scheduledAt!.localeCompare(b.content.scheduledAt!));

  const active = brand?.channels.map((c) => c.type) ?? [];
  const headline =
    posts.length === 0
      ? "Aucune publication aujourd’hui"
      : `${plural(done, "publication partie", "publications parties")}, ${posts.length - done} encore à venir`;

  return (
    <>
      <div className="flex min-h-11 flex-wrap items-center gap-3">
        <h1 className="mr-auto text-[28px] leading-tight tracking-tight">{day || "Aujourd’hui"}</h1>
        <Button asChild variant="outline">
          <Link href="/dashboard/calendar">Ouvrir le calendrier</Link>
        </Button>
        {canWrite && (
          <Button asChild>
            <Link href="/dashboard/contents/new">
              <Plus aria-hidden="true" />
              Nouveau contenu
            </Link>
          </Button>
        )}
      </div>

      {error && <p role="alert" className="text-danger">{error}</p>}

      <section className={cn(card, "grid items-center gap-8 p-5 sm:p-8 xl:grid-cols-[1.3fr_1fr] xl:gap-12")}>
        <Dial
          posts={posts}
          now={hour}
          place={cityOf(zone)}
          dimmed={brand ? CHANNELS.map((c) => c.type).filter((t) => !active.includes(t)) : []}
          description={`Journée de ${summary.name}. ${headline}.`}
          className="mx-auto max-w-[560px]"
        />
        <div className="flex min-w-0 flex-col gap-5">
          <h2 className="text-2xl leading-tight tracking-tight">{contents ? headline : "Chargement de la journée"}</h2>
          {next.length > 0 ? (
            <ul>
              {next.slice(0, 7).map(({ content, target }) => {
                const late = isLate(content, target);
                const at = inZone(content.scheduledAt!, zone);
                return (
                  <li key={target.id} className="border-t">
                    <Link
                      href={`/dashboard/contents/${content.id}`}
                      className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 py-3 hover:bg-paper"
                    >
                      <span className="font-semibold">{at.date === date ? at.time : formatDay(at.date, { day: "numeric", month: "short" })}</span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{content.title || "Sans titre"}</span>
                        <span className="text-sm text-muted">{channelLabel(target.channel.type)}</span>
                      </span>
                      <Status status={content.status} late={late} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : contents && summary._count.channels === 0 ? (
            <p className="text-soft">
              Pour commencer,{" "}
              <Link href={`/dashboard/brands/${summary.id}#canaux`} className="text-ink underline underline-offset-4">
                ajoutez les canaux de {summary.name}
              </Link>
            </p>
          ) : contents && canWrite && posts.length === 0 ? (
            <p className="text-soft">
              Il reste de la place sur le cadran.{" "}
              <Link href={`/dashboard/contents/new?date=${date}`} className="text-ink underline underline-offset-4">
                Préparer un contenu pour aujourd’hui
              </Link>
            </p>
          ) : null}
          {next.length > 7 && (
            <Link href="/dashboard/contents" className="underline underline-offset-4">Voir les {next.length - 7} autres</Link>
          )}
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className={cn(card, "overflow-hidden")}>
          <h2 className="px-4 pb-4 pt-6 text-lg sm:px-6">En attente d’accord</h2>
          {waiting.length ? (
            <ul>
              {waiting.slice(0, 6).map((content) => (
                <li key={content.id} className="border-t">
                  <ContentRow content={content} timezone={zone} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="border-t px-4 py-4 text-soft sm:px-6">{contents ? "Rien n’attend de réponse" : "Chargement"}</p>
          )}
        </section>
        <section className={cn(card, "p-6 pb-2")}>
          <div className="flex items-center justify-between gap-3 pb-4">
            <h2 className="text-lg">Canaux</h2>
            <Link href={`/dashboard/brands/${summary.id}#canaux`} className="underline underline-offset-4">Gérer</Link>
          </div>
          <ul>
            {brand?.channels.map((channel) => (
              <li key={channel.id} className="flex min-h-14 items-center justify-between gap-4 border-t">
                <span className="font-semibold">{channelLabel(channel.type)}</span>
                <span className="text-sm text-soft">{channel.status === "connected" ? "Connecté" : "Publication à la main"}</span>
              </li>
            ))}
            {brand?.channels.length === 0 && <li className="border-t py-4 text-soft">Aucun canal pour l’instant</li>}
            {!brand && <li className="border-t py-4 text-soft">Chargement</li>}
          </ul>
        </section>
      </div>
    </>
  );
}
