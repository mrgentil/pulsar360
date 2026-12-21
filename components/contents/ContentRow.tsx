import Link from "next/link";
import { isLate } from "@/lib/contents";
import { channelLabel } from "@/lib/labels";
import { formatShort } from "@/lib/time";
import type { ContentSummary } from "@/types/content";
import Status from "./Status";

export default function ContentRow({ content, timezone }: { content: ContentSummary; timezone: string }) {
  return (
    <Link
      href={`/dashboard/contents/${content.id}`}
      className="flex flex-wrap items-center gap-x-6 gap-y-1 px-4 py-4 transition-colors -outline-offset-2 hover:bg-paper sm:px-6"
    >
      <span className="min-w-0 flex-[1_1_260px]">
        <span className="block truncate font-semibold">{content.title || "Sans titre"}</span>
        <span className="block truncate text-sm text-muted">
          {content.targets.map((t) => channelLabel(t.channel.type)).join(", ") || "Aucun canal"}
        </span>
      </span>
      <span className="text-soft sm:w-40">{content.scheduledAt ? formatShort(content.scheduledAt, timezone) : "Sans date"}</span>
      <span className="sm:w-28">
        <Status status={content.status} late={content.targets.some((t) => isLate(content, t))} />
      </span>
    </Link>
  );
}
