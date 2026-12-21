import { channelLabel } from "@/lib/labels";
import { formatShort } from "@/lib/time";
import type { ChannelType } from "@/types/brand";
import type { ContentEvent } from "@/types/content";

const VERB: Record<ContentEvent["kind"], string> = {
  created: "a créé ce contenu",
  edited: "a modifié le contenu",
  submitted: "a demandé une validation",
  approved: "a validé",
  returned: "a demandé une correction",
  published: "a publié sur",
  unpublished: "a annulé la publication sur",
};

export default function History({ events, timezone }: { events: ContentEvent[]; timezone: string }) {
  return (
    <section>
      <h2 className="pb-4 text-lg">Historique</h2>
      <ol>
        {events.map((event) => {
          const onChannel = event.kind === "published" || event.kind === "unpublished";
          return (
            <li key={event.id} className="border-t py-3">
              <p>
                <span className="font-semibold">{event.actorName}</span> {VERB[event.kind]}
                {onChannel && event.note && ` ${channelLabel(event.note as ChannelType)}`}
              </p>
              {event.note && !onChannel && <p className="whitespace-pre-wrap break-words pt-1 text-soft">« {event.note} »</p>}
              <p className="text-sm text-muted">{formatShort(event.createdAt, timezone)}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
