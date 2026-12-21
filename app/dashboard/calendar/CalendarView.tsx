"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useSession } from "@/components/app/Session";
import { useBrand } from "@/components/app/useBrand";
import { useNow } from "@/components/app/useNow";
import { useContents } from "@/components/contents/useContents";
import { Button } from "@/components/ui/button";
import { isLate, STATUS } from "@/lib/contents";
import { channelLabel, CHANNELS } from "@/lib/labels";
import { addDays, formatDay, inZone, isDate, toUTC, weekStart } from "@/lib/time";
import { cn } from "@/lib/utils";
import { Role } from "@/types/brand";
import type { ContentSummary, ContentTarget } from "@/types/content";

type Entry = { content: ContentSummary; target: ContentTarget; date: string; time: string };

const TONES = {
  DRAFT: "border border-dashed border-control bg-white text-soft",
  REVIEW: "bg-[#fff1dd] text-ink ring-[1.5px] ring-inset ring-orange",
  SCHEDULED: "bg-night text-white",
  PUBLISHED: "bg-[#e6ecef] text-soft",
};
const LEGEND = ["SCHEDULED", "REVIEW", "DRAFT", "PUBLISHED"] as const;

function toneOf({ content, target }: Entry) {
  if (target.publishedAt) return TONES.PUBLISHED;
  return content.status === "REVIEW" || content.status === "DRAFT" ? TONES[content.status] : TONES.SCHEDULED;
}

function EntryCard({ entry, showChannel = false }: { entry: Entry; showChannel?: boolean }) {
  const { content, target, time } = entry;
  const late = isLate(content, target);
  return (
    <Link
      href={`/dashboard/contents/${content.id}`}
      className={cn("block rounded-lg px-3 py-2.5 text-sm leading-snug hover:opacity-90", toneOf(entry))}
    >
      <span className="block font-semibold">
        {time}
        {late && " · à publier"}
      </span>
      {showChannel && <span className="block">{channelLabel(target.channel.type)}</span>}
      <span className="line-clamp-3 break-words">{content.title || "Sans titre"}</span>
      <span className="sr-only">, {target.publishedAt ? "Publié" : STATUS[content.status]}</span>
    </Link>
  );
}

export default function CalendarView() {
  const { current } = useSession();
  const zone = current?.timezone ?? "Africa/Kinshasa";
  const { brand } = useBrand(current?.id ?? null);
  const { date: today } = useNow(zone);
  const asked = useSearchParams().get("semaine");
  const start = weekStart(isDate(asked) ? asked : today || inZone(new Date(), zone).date);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const { contents, error } = useContents(
    current?.id,
    toUTC(start, "00:00", zone).toISOString(),
    toUTC(addDays(start, 7), "00:00", zone).toISOString()
  );

  const entries: Entry[] = (contents ?? []).flatMap((content) => {
    const { date, time } = inZone(content.scheduledAt!, zone);
    return content.targets.map((target) => ({ content, target, date, time }));
  });
  const rows = CHANNELS.filter(
    (c) => brand?.channels.some((b) => b.type === c.type) || entries.some((e) => e.target.channel.type === c.type)
  );
  const canWrite = current && current.members[0].role !== Role.VIEWER;
  const end = days[6];
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  const title = `${formatDay(start, { day: "numeric", ...(!sameMonth && { month: "long" }) })} au ${formatDay(end, { day: "numeric", month: "long" })}`;
  const week = (offset: number) => `/dashboard/calendar?semaine=${addDays(start, offset)}`;

  const add = (day: string) =>
    canWrite && (!today || day >= today) ? (
      <Link
        href={`/dashboard/contents/new?date=${day}`}
        aria-label={`Ajouter un contenu le ${formatDay(day, { weekday: "long", day: "numeric", month: "long" })}`}
        className="grid size-9 place-items-center rounded-lg text-muted transition-colors hover:bg-paper hover:text-ink"
      >
        <Plus aria-hidden="true" className="size-[18px]" />
      </Link>
    ) : null;

  return (
    <>
      <div className="flex min-h-11 flex-wrap items-center gap-3">
        <h1 className="mr-auto text-[28px] leading-tight tracking-tight">{title}</h1>
        <Button asChild variant="outline" size="icon">
          <Link href={week(-7)} aria-label="Semaine précédente"><ChevronLeft aria-hidden="true" /></Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/dashboard/calendar">Cette semaine</Link>
        </Button>
        <Button asChild variant="outline" size="icon">
          <Link href={week(7)} aria-label="Semaine suivante"><ChevronRight aria-hidden="true" /></Link>
        </Button>
        {canWrite && (
          <Button asChild>
            <Link href="/dashboard/contents/new"><Plus aria-hidden="true" />Nouveau contenu</Link>
          </Button>
        )}
      </div>

      <ul className="flex flex-wrap gap-x-6 gap-y-2 text-soft">
        {LEGEND.map((status) => (
          <li key={status} className="flex items-center gap-2">
            <span aria-hidden="true" className={cn("size-4 rounded", TONES[status])} />
            {STATUS[status]}
          </li>
        ))}
      </ul>

      {error && <p role="alert" className="text-danger">{error}</p>}
      {!current && <p className="text-soft">Créez une marque pour ouvrir son calendrier.</p>}

      {/* Téléphone : une liste par jour */}
      <ol className="flex flex-col gap-3 lg:hidden">
        {days.map((day) => {
          const list = entries.filter((e) => e.date === day);
          return (
            <li key={day} className="rounded-2xl border bg-white p-4">
              <div className="flex min-h-9 items-center justify-between">
                <h2 className={cn("text-base", day === today && "underline decoration-orange decoration-3 underline-offset-6")}>
                  {formatDay(day, { weekday: "long", day: "numeric" })}
                </h2>
                {add(day)}
              </div>
              {list.length > 0 && (
                <div className="flex flex-col gap-2 pt-3">
                  {list.map((entry) => <EntryCard key={entry.target.id} entry={entry} showChannel />)}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {/* Ordinateur : un canal par ligne */}
      {current && (
        <div className="hidden overflow-x-auto rounded-2xl border bg-white lg:block">
          <table className="w-full min-w-[920px] table-fixed border-collapse text-left">
            <caption className="sr-only">Contenus de la semaine, par canal et par jour</caption>
            <thead>
              <tr>
                <th className="w-28"><span className="sr-only">Canal</span></th>
                {days.map((day) => (
                  <th key={day} scope="col" className="border-l py-2 pl-3 pr-1 font-normal text-soft">
                    <span className="flex min-h-9 items-center justify-between">
                      <span>
                        <span className="inline-block w-10">{formatDay(day, { weekday: "short" })}</span>
                        <span
                          className={cn(
                            "text-lg font-semibold text-ink",
                            day === today && "inline-grid size-8 place-items-center rounded-full bg-orange"
                          )}
                        >
                          {Number(day.slice(8))}
                        </span>
                      </span>
                      {add(day)}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((channel) => (
                <tr key={channel.type}>
                  <th scope="row" className="border-t p-4 align-top font-semibold">{channel.label}</th>
                  {days.map((day) => (
                    <td key={day} className="h-24 border-l border-t p-2 align-top">
                      <div className="flex flex-col gap-2">
                        {entries
                          .filter((e) => e.date === day && e.target.channel.type === channel.type)
                          .map((entry) => <EntryCard key={entry.target.id} entry={entry} />)}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {brand && rows.length === 0 && (
            <p className="border-t p-6 text-soft">
              {brand.name} n’a pas encore de canal.{" "}
              <Link href={`/dashboard/brands/${brand.id}#canaux`} className="text-ink underline underline-offset-4">Ajouter un canal</Link>
            </p>
          )}
        </div>
      )}
    </>
  );
}
