"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { useSession } from "@/components/app/Session";
import ContentRow from "@/components/contents/ContentRow";
import { useContents } from "@/components/contents/useContents";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Role } from "@/types/brand";
import type { ContentStatus } from "@/types/content";

const FILTERS: { label: string; status: ContentStatus | null }[] = [
  { label: "Tous", status: null },
  { label: "À valider", status: "REVIEW" },
  { label: "Brouillons", status: "DRAFT" },
  { label: "Validés", status: "SCHEDULED" },
  { label: "Publiés", status: "PUBLISHED" },
];

export default function ContentsPage() {
  const { current } = useSession();
  const { contents, error } = useContents(current?.id);
  const [filter, setFilter] = useState<ContentStatus | null>(null);
  const shown = contents?.filter((c) => !filter || c.status === filter) ?? [];
  const canWrite = current && current.members[0].role !== Role.VIEWER;

  return (
    <>
      <div className="flex min-h-11 flex-wrap items-center gap-4">
        <h1 className="mr-auto text-[28px] leading-tight tracking-tight">Contenus</h1>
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
      {current && !contents && !error && <p role="status" className="text-soft">Chargement des contenus</p>}
      {!current && (
        <p className="text-soft">
          Un contenu appartient à une marque.{" "}
          <Link href="/dashboard/brands?nouvelle=1" className="text-ink underline underline-offset-4">Créer une marque</Link>
        </p>
      )}

      {contents?.length === 0 && (
        <div className="flex flex-col items-start gap-5 rounded-2xl border bg-white p-6 sm:p-8">
          <div>
            <h2 className="text-xl">Aucun contenu pour {current?.name}</h2>
            <p className="mt-1.5 max-w-lg text-soft">
              Écrivez une fois, adaptez par canal, puis envoyez le lien de validation à votre client.
            </p>
          </div>
          {canWrite && (
            <Button asChild>
              <Link href="/dashboard/contents/new">Écrire le premier</Link>
            </Button>
          )}
        </div>
      )}

      {!!contents?.length && (
        <>
          <div role="group" aria-label="Filtrer par état" className="flex flex-wrap gap-2">
            {FILTERS.map(({ label, status }) => {
              const count = status ? contents.filter((c) => c.status === status).length : contents.length;
              const on = filter === status;
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setFilter(status)}
                  className={cn(
                    "min-h-11 rounded-[10px] px-4 transition-colors",
                    on ? "bg-night font-semibold text-white" : "text-soft hover:bg-white hover:text-ink"
                  )}
                >
                  {label} <span className={on ? "text-white/80" : "text-muted"}>{count}</span>
                </button>
              );
            })}
          </div>
          {shown.length ? (
            <ul className="overflow-hidden rounded-2xl border bg-white">
              {shown.map((content) => (
                <li key={content.id} className="border-t first:border-t-0">
                  <ContentRow content={content} timezone={current!.timezone} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-soft">Aucun contenu dans cet état</p>
          )}
        </>
      )}
    </>
  );
}
