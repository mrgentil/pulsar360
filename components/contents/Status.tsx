import { STATUS } from "@/lib/contents";
import { cn } from "@/lib/utils";
import type { ContentStatus } from "@/types/content";

/** Même code que le cadran : plein bleu = parti, plein orange = validé, cercle orange = à valider. */
export default function Status({ status, late = false }: { status: ContentStatus; late?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 whitespace-nowrap", late && "font-semibold")}>
      <span
        aria-hidden="true"
        className={cn(
          "size-3 rounded-full",
          status === "PUBLISHED" && "bg-night",
          (status === "SCHEDULED" || status === "APPROVED") && "bg-orange",
          status === "REVIEW" && "border-3 border-orange",
          status === "DRAFT" && "border border-dashed border-control",
          status === "FAILED" && "bg-danger"
        )}
      />
      {late ? "À publier" : STATUS[status]}
    </span>
  );
}
