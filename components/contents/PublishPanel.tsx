"use client";

import { Check, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { textOf, whatsappLink } from "@/lib/contents";
import { channelLabel } from "@/lib/labels";
import { formatShort } from "@/lib/time";
import { ChannelType } from "@/types/brand";
import type { Content } from "@/types/content";
import CopyButton from "./CopyButton";

/** Tant que les plateformes ne sont pas reliées, on publie à la main et on le note ici. */
export default function PublishPanel({
  content,
  timezone,
  canWrite,
  busy,
  onToggle,
}: {
  content: Content;
  timezone: string;
  canWrite: boolean;
  busy: boolean;
  onToggle: (targetId: string, published: boolean) => void;
}) {
  return (
    <section>
      <h2 className="text-lg">{content.status === "PUBLISHED" ? "En ligne partout" : "À publier"}</h2>
      {content.status !== "PUBLISHED" && (
        <p className="pt-1 text-soft">Copiez le texte, publiez-le, puis notez-le ici pour toute l’équipe.</p>
      )}
      <ul className="pt-4">
        {content.targets.map((target) => {
          const text = textOf(content, target);
          const name = channelLabel(target.channel.type);
          return (
            <li key={target.id} className="flex flex-col gap-3 border-t py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">{name}</span>
                {target.publishedAt && (
                  <span className="flex items-center gap-1.5 text-sm text-soft">
                    <Check aria-hidden="true" className="size-4" strokeWidth={2.2} />
                    {formatShort(target.publishedAt, timezone)}
                  </span>
                )}
              </div>
              {canWrite &&
                (target.publishedAt ? (
                  <button
                    type="button"
                    className="min-h-11 self-start text-soft underline underline-offset-4"
                    disabled={busy}
                    onClick={() => onToggle(target.id, false)}
                  >
                    Finalement non publié<span className="sr-only"> sur {name}</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {target.channel.type === ChannelType.WHATSAPP ? (
                      <Button asChild variant="outline">
                        <a href={whatsappLink(text)} target="_blank" rel="noopener noreferrer">
                          <Send aria-hidden="true" />
                          Ouvrir WhatsApp
                        </a>
                      </Button>
                    ) : (
                      <CopyButton text={text} label="Copier le texte" />
                    )}
                    <Button variant="night" disabled={busy} onClick={() => onToggle(target.id, true)}>
                      C’est publié<span className="sr-only"> sur {name}</span>
                    </Button>
                  </div>
                ))}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
