"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import BrandMark from "@/components/app/BrandMark";
import Logo from "@/components/Logo";
import Versions from "@/components/contents/Versions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { AnimatePresence, motion } from "motion/react";
import FormAlert from "@/components/form/FormAlert";
import Shake from "@/components/form/Shake";
import { useValidation } from "@/components/form/useValidation";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/api";
import { mediaURL, reviewAPI } from "@/lib/api/contents";
import { cityOf } from "@/lib/labels";
import { formatMoment } from "@/lib/time";
import { imageURL } from "@/lib/image";
import { initials } from "@/lib/utils";
import { maxLength, minLength, required } from "@/lib/validation";
import type { Review } from "@/types/content";

const NAME_KEY = "pulsar360.reviewer";

/** Ouverte depuis WhatsApp, sur téléphone, par quelqu'un qui n'a pas de compte : deux gestes suffisent. */
export default function ReviewView({ token }: { token: string }) {
  const [review, setReview] = useState<Review | null>(null);
  const [failed, setFailed] = useState("");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [correcting, setCorrecting] = useState(false);
  const [sendError, setSendError] = useState("");
  const v = useValidation(
    { name, note },
    {
      name: [required("Indiquez votre nom"), minLength(2, "Indiquez votre nom en entier"), maxLength(70, "Le nom")],
      note: [required("Dites ce qu’il faut corriger"), maxLength(1000, "Le message")],
    }
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    try {
      setName(localStorage.getItem(NAME_KEY) ?? "");
    } catch {
      // Sans stockage, on redemande le nom
    }
    reviewAPI
      .view(token)
      .then((data) => active && setReview(data))
      .catch((err) => active && setFailed(errorMessage(err, "Ce contenu n’a pas pu être chargé. Réessayez dans un instant.")));
    return () => {
      active = false;
    };
  }, [token]);

  async function decide(decision: "approved" | "returned") {
    setSendError("");
    if (!v.validate(decision === "returned" ? ["name", "note"] : ["name"])) return;
    setBusy(true);
    try {
      setReview(await reviewAPI.decide(token, { decision, name: name.trim(), ...(decision === "returned" && { note: note.trim() }) }));
      try {
        localStorage.setItem(NAME_KEY, name.trim());
      } catch {
        // Confort seulement
      }
      window.scrollTo({ top: 0 });
    } catch (err) {
      setSendError(errorMessage(err, "Votre réponse n’est pas partie. Réessayez."));
      // Quelqu'un d'autre a pu répondre entre-temps
      reviewAPI.view(token).then(setReview).catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }

  if (failed) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-[640px] flex-col items-start justify-center gap-5 px-5 py-10">
        <Logo />
        <h1 className="text-3xl leading-tight tracking-tight">Contenu indisponible</h1>
        <p className="text-soft">{failed}</p>
      </main>
    );
  }
  if (!review) {
    return (
      <main className="grid min-h-dvh place-items-center text-soft" role="status">
        Ouverture du contenu
      </main>
    );
  }

  const { brand, agency, decision } = review;

  return (
    <div className="min-h-dvh bg-paper">
      {agency && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
          className="border-b bg-white"
        >
          <div className="mx-auto flex w-full max-w-[640px] items-center gap-3 px-4 py-3">
            {agency.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageURL(agency.logoUrl)!} alt="" className="size-9 shrink-0 rounded-lg border bg-white object-contain p-0.5" />
            ) : (
              <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg bg-night text-sm font-semibold text-white">
                {initials(agency.name)}
              </span>
            )}
            <p className="min-w-0 text-soft">
              <span className="font-semibold text-ink">{agency.name}</span> vous propose ce contenu
            </p>
          </div>
        </motion.div>
      )}
      <main className="mx-auto flex w-full max-w-[640px] flex-col gap-5 px-4 py-6 sm:py-10">
        <header className="flex items-center gap-3">
          <BrandMark brand={brand} className="size-12 rounded-xl text-lg" />
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold leading-tight">{brand.name}</p>
            {review.scheduledAt && (
              <p className="text-soft">
                {formatMoment(review.scheduledAt, brand.timezone)}, heure de {cityOf(brand.timezone)}
              </p>
            )}
          </div>
        </header>

        {decision && (
          <section role="status" className={decision === "approved" ? "rounded-2xl bg-night p-6 text-white" : "rounded-2xl bg-[#fff1dd] p-6"}>
            <h1 className="flex items-center gap-2.5 text-2xl leading-tight tracking-tight">
              {decision === "approved" && <Check aria-hidden="true" className="size-6 text-orange" strokeWidth={2.4} />}
              {decision === "approved" ? "C’est validé, merci" : "Correction demandée"}
            </h1>
            <p className="pt-1.5">
              {decision === "approved"
                ? `${agency ? `L’équipe de ${agency.name}` : "L’équipe"} est prévenue et peut publier.`
                : "L’équipe a reçu votre message. Vous aurez un nouveau lien après la correction."}
            </p>
          </section>
        )}

        <article className="rounded-2xl border bg-white p-5 sm:p-8">
          {!decision && <h1 className="pb-5 text-2xl leading-tight tracking-tight">{review.title}</h1>}
          <Versions image={review.image && mediaURL(review.image)} versions={review.versions} />
        </article>

        {!decision && (
          <form
            noValidate
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              decide(correcting ? "returned" : "approved");
            }}
            className="flex flex-col gap-4 rounded-2xl border bg-white p-5 sm:p-8"
          >
            <Field id="name" label="Votre nom" error={v.errorOf("name")}>
              <Input {...v.field("name", false)} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <AnimatePresence initial={false}>
              {correcting && (
                <motion.div
                  key="note"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
                  className="-m-1 overflow-hidden p-1"
                >
                  <Field id="note" label="Ce qu’il faut corriger" error={v.errorOf("note")}>
                    <Textarea {...v.field("note", false)} rows={4} autoFocus value={note} onChange={(e) => setNote(e.target.value)} />
                  </Field>
                </motion.div>
              )}
            </AnimatePresence>
            <FormAlert message={sendError} />
            <Shake trigger={v.attempts} className="grid gap-3 sm:grid-cols-2">
              <Button type="submit" disabled={busy} className="min-h-13 text-lg">
                {busy ? "Envoi en cours" : correcting ? "Envoyer la correction" : "Approuver"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                className="min-h-13"
                onClick={() => {
                  setCorrecting(!correcting);
                  setSendError("");
                }}
              >
                {correcting ? "Annuler" : "Demander une correction"}
              </Button>
            </Shake>
          </form>
        )}

        {/* Forfait Agence : la page reste aux seules couleurs de l'agence */}
        {!review.whiteLabel && (
          <footer className="flex flex-wrap items-center justify-center gap-x-2 py-4 text-sm text-muted">
            Validation avec
            <Link href="/" className="font-semibold text-ink underline underline-offset-4">Pulsar360</Link>
          </footer>
        )}
      </main>
    </div>
  );
}
