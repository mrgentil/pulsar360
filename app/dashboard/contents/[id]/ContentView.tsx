"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import ConfirmDialog from "@/components/app/ConfirmDialog";
import { useSession } from "@/components/app/Session";
import { useBrand } from "@/components/app/useBrand";
import Editor from "@/components/contents/Editor";
import History from "@/components/contents/History";
import PublishPanel from "@/components/contents/PublishPanel";
import ReviewPanel from "@/components/contents/ReviewPanel";
import Status from "@/components/contents/Status";
import Versions from "@/components/contents/Versions";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { notifyError } from "@/lib/notify";
import { contentsAPI, mediaURL } from "@/lib/api/contents";
import { isLate, textOf } from "@/lib/contents";
import { formatMoment } from "@/lib/time";
import { Role } from "@/types/brand";
import type { Content, SaveContentData } from "@/types/content";

export default function ContentView() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const sendNow = useSearchParams().get("envoyer") === "1";
  const { current } = useSession();
  const brandId = current?.id ?? null;
  const { brand } = useBrand(brandId);
  const [content, setContent] = useState<Content | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [asking, setAsking] = useState<"edit" | "delete" | null>(null);
  const sent = useRef(false);

  const role = current?.members[0].role;
  const canApprove = role === Role.OWNER || role === Role.ADMIN;
  const canWrite = canApprove || role === Role.EDITOR;

  /** Envoie en validation et garde le lien, visible cette fois seulement. */
  const submit = useCallback(async () => {
    if (!brandId) return;
    const result = await contentsAPI.submit(brandId, id);
    setContent(result.content);
    setLink(`${window.location.origin}/valider/${result.review.token}`);
  }, [brandId, id]);

  useEffect(() => {
    if (!brandId) return;
    let active = true;
    setError("");

    (async () => {
      try {
        if (sendNow && !sent.current) {
          sent.current = true;
          // Retire « envoyer » de l'adresse : recharger la page ne doit pas renvoyer
          window.history.replaceState(null, "", window.location.pathname);
          await submit().catch((err) => notifyError(err, "Le contenu n’a pas pu être envoyé"));
        }
        const data = await contentsAPI.get(brandId, id);
        if (active) setContent(data);
      } catch (err) {
        if (active) setError(errorMessage(err, "Ce contenu n’a pas pu être chargé."));
      }
    })();

    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      contentsAPI.get(brandId, id).then((data) => active && setContent(data)).catch(() => undefined);
    };
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [brandId, id, sendNow, submit]);

  async function run(action: () => Promise<void>, failed: string) {
    setBusy(true);
    try {
      await action();
    } catch (err) {
      notifyError(err, failed);
      // L'état a pu changer ailleurs : on affiche ce que le serveur connaît
      if (brandId) contentsAPI.get(brandId, id).then(setContent).catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }

  async function save(data: SaveContentData, thenSubmit: boolean) {
    await run(async () => {
      setContent(await contentsAPI.update(brandId!, id, data));
      setLink(null);
      if (thenSubmit) await submit();
      else toast.success("Brouillon enregistré");
      setEditing(false);
    }, "Le contenu n’a pas pu être enregistré");
  }

  const back = (
    <Link href="/dashboard/contents" className="inline-flex min-h-11 items-center gap-2 self-start text-soft hover:text-ink">
      <ArrowLeft aria-hidden="true" className="size-[18px]" strokeWidth={1.6} />
      Contenus
    </Link>
  );

  if (error || !current) {
    return (
      <>
        {back}
        <h1 className="text-[28px] leading-tight tracking-tight">Contenu indisponible</h1>
        <p role="alert" className="text-soft">{error || "Choisissez d’abord une marque."}</p>
      </>
    );
  }
  if (!content || !brand) {
    return (
      <>
        {back}
        <p role="status" className="text-soft">Chargement du contenu</p>
      </>
    );
  }

  const isDraft = content.status === "DRAFT";
  const started = content.targets.some((t) => t.publishedAt);
  const late = content.targets.some((t) => isLate(content, t));
  const correction = isDraft && content.events.find((e) => e.kind !== "edited")?.kind === "returned"
    ? content.events.find((e) => e.kind === "returned")
    : null;
  const showEditor = canWrite && (isDraft || editing);

  return (
    <>
      {back}
      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-[1_1_280px]">
          <h1 className="break-words text-[28px] leading-tight tracking-tight">{content.title || "Sans titre"}</h1>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 text-soft">
            <Status status={content.status} late={late} />
            {content.scheduledAt && <span>{formatMoment(content.scheduledAt, brand.timezone)}</span>}
          </p>
        </div>
        {canWrite && !showEditor && !started && (
          <Button variant="outline" onClick={() => setAsking("edit")}>Modifier</Button>
        )}
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="flex min-w-0 flex-col gap-6">
          {correction && (
            <section className="rounded-2xl bg-[#fff1dd] p-5 sm:px-8">
              <h2 className="text-base">{correction.actorName} demande une correction</h2>
              <p className="whitespace-pre-wrap break-words pt-1">{correction.note}</p>
            </section>
          )}
          <div className="rounded-2xl border bg-white p-5 sm:p-8">
            {showEditor ? (
              <Editor
                key={`${content.id}-${content.updatedAt}`}
                brand={brand}
                content={content}
                onSave={save}
                onCancel={editing ? () => setEditing(false) : undefined}
              />
            ) : (
              <Versions
                image={content.image && mediaURL(content.image.url)}
                versions={content.targets.map((t) => ({ channel: t.channel.type, text: textOf(content, t) }))}
              />
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          {content.status === "REVIEW" && !editing && (canWrite || canApprove) && (
            <div className="rounded-2xl border bg-white p-6">
              <ReviewPanel
                brandName={brand.name}
                title={content.title || "Sans titre"}
                link={link}
                canWrite={canWrite}
                canApprove={canApprove}
                busy={busy}
                onNewLink={() => run(submit, "Le lien n’a pas pu être créé")}
                onApprove={() =>
                  run(async () => {
                    setContent(await contentsAPI.approve(brand.id, id));
                    toast.success("Contenu validé");
                  }, "Le contenu n’a pas pu être validé")
                }
                onGiveBack={(note) =>
                  run(async () => {
                    setContent(await contentsAPI.giveBack(brand.id, id, note));
                    toast.success("Correction demandée");
                  }, "La correction n’a pas pu être demandée")
                }
              />
            </div>
          )}
          {(content.status === "SCHEDULED" || content.status === "PUBLISHED") && !editing && (
            <div className="rounded-2xl border bg-white p-6 pb-2">
              <PublishPanel
                content={content}
                timezone={brand.timezone}
                canWrite={canWrite}
                busy={busy}
                onToggle={(targetId, published) =>
                  run(
                    async () => setContent(await contentsAPI.markPublished(brand.id, id, targetId, published)),
                    "Le changement n’a pas pu être enregistré"
                  )
                }
              />
            </div>
          )}
          <div className="rounded-2xl border bg-white p-6 pb-2">
            <History events={content.events} timezone={brand.timezone} />
          </div>
          {(isDraft ? canWrite : canApprove) && (
            <button
              type="button"
              className="min-h-11 self-start text-danger underline underline-offset-4"
              onClick={() => setAsking("delete")}
            >
              Supprimer ce contenu
            </button>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={asking === "edit"}
        title="Modifier ce contenu ?"
        text="Dès que vous enregistrez, il redevient un brouillon : l’accord donné et le lien envoyé sont annulés, il faudra le faire valider à nouveau."
        action="Modifier"
        tone="night"
        onClose={() => setAsking(null)}
        onConfirm={() => setEditing(true)}
      />
      <ConfirmDialog
        open={asking === "delete"}
        title="Supprimer ce contenu ?"
        text="Son texte et son historique seront supprimés définitivement."
        action="Supprimer"
        onClose={() => setAsking(null)}
        onConfirm={() =>
          run(async () => {
            await contentsAPI.remove(brand.id, id);
            toast.success("Contenu supprimé");
            router.replace("/dashboard/contents");
          }, "Le contenu n’a pas pu être supprimé")
        }
      />
    </>
  );
}
