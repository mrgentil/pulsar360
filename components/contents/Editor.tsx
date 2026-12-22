"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { TriangleAlert } from "lucide-react";
import ErrorText from "@/components/form/ErrorText";
import Shake from "@/components/form/Shake";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { forbiddenIn, smsCount } from "@/lib/contents";
import { channelLabel, cityOf } from "@/lib/labels";
import { inZone, toUTC } from "@/lib/time";
import { cn, plural } from "@/lib/utils";
import { ChannelType, type Brand } from "@/types/brand";
import type { Content, SaveContentData } from "@/types/content";
import ImagePicker from "./ImagePicker";

const INSTAGRAM_MAX = 2200;

export default function Editor({
  brand,
  content,
  initialDate = "",
  onSave,
  onCancel,
}: {
  brand: Brand;
  content?: Content;
  initialDate?: string;
  /** submit : enregistrer, puis envoyer en validation */
  onSave: (data: SaveContentData, submit: boolean) => Promise<void>;
  onCancel?: () => void;
}) {
  const planned = content?.scheduledAt ? inZone(content.scheduledAt, brand.timezone) : null;
  const [title, setTitle] = useState(content?.title ?? "");
  const [body, setBody] = useState(content?.body ?? "");
  const [date, setDate] = useState(planned?.date ?? initialDate);
  const [time, setTime] = useState(planned?.time ?? "");
  const [image, setImage] = useState(content?.image ?? null);
  // Un canal choisi a une entrée ; null = il utilise le texte commun
  const [versions, setVersions] = useState<Record<string, string | null>>(() =>
    content
      ? Object.fromEntries(content.targets.map((t) => [t.channelId, t.body]))
      : brand.channels.length === 1
        ? { [brand.channels[0].id]: null }
        : {}
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"save" | "submit" | null>(null);

  const chosen = brand.channels.filter((c) => c.id in versions);
  const draft = JSON.stringify([title, body, date, time, image?.id, versions]);
  const [saved] = useState(draft);
  const dirty = draft !== saved;

  const [attempts, setAttempts] = useState(0);

  // Une erreur disparaît dès que son champ change, les autres restent
  const drop = (...keys: string[]) =>
    setErrors((all) => (keys.some((k) => k in all) ? Object.fromEntries(Object.entries(all).filter(([k]) => !keys.includes(k))) : all));
  useEffect(() => drop("title"), [title]);
  useEffect(() => drop("channels", "body"), [versions]);
  useEffect(() => drop("body"), [body]);
  useEffect(() => drop("date"), [date, time]);

  // Prévient avant de fermer l'onglet avec un texte non enregistré
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const banned = useMemo(
    () => forbiddenIn([title, body, ...Object.values(versions)].join("\n"), brand.forbidden),
    [title, body, versions, brand.forbidden]
  );

  async function save(submit: boolean) {
    const found: Record<string, string> = {};
    if (!title.trim()) found.title = "Donnez un titre, pour vous y retrouver";
    if (!!date !== !!time) found.date = "Indiquez la date et l’heure";
    if (submit) {
      if (!chosen.length) found.channels = "Choisissez au moins un canal";
      if (!body.trim() && (!chosen.length || chosen.some((c) => !versions[c.id]?.trim()))) found.body = "Écrivez le texte";
      if (!date || !time) found.date = "Choisissez une date et une heure";
      else if (toUTC(date, time, brand.timezone) <= new Date()) found.date = "Cette date est déjà passée";
    }
    setErrors(found);
    if (Object.keys(found).length) {
      setAttempts((n) => n + 1);
      // Le focus va au premier champ à corriger, dans l'ordre de l'écran
      const targets: [string, string][] = [
        ["title", "#title"],
        ["channels", "#canaux-choix input"],
        ["body", "#body"],
        ["date", "#date"],
      ];
      const target = targets.find(([k]) => k in found)?.[1];
      if (target) requestAnimationFrame(() => document.querySelector<HTMLElement>(target)?.focus());
      return;
    }

    setBusy(submit ? "submit" : "save");
    try {
      await onSave(
        {
          title: title.trim(),
          body: body.trim(),
          scheduledAt: date && time ? toUTC(date, time, brand.timezone).toISOString() : null,
          mediaId: image?.id ?? null,
          targets: chosen.map((c) => ({ channelId: c.id, body: versions[c.id]?.trim() || null })),
        },
        submit
      );
    } finally {
      setBusy(null);
    }
  }

  function limits(type: ChannelType, text: string) {
    if (type === ChannelType.INSTAGRAM && text.length > INSTAGRAM_MAX)
      return `Trop long pour Instagram : ${text.length} caractères sur ${INSTAGRAM_MAX}`;
    if (type === ChannelType.SMS && smsCount(text) > 1) return `Ce texte compte pour ${smsCount(text)} SMS par personne`;
    return null;
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        save(true);
      }}
    >
      <Field id="title" label="Titre" hint="Pour votre équipe, il n’est pas publié" error={errors.title}>
        <Input id="title" value={title} maxLength={120} aria-invalid={!!errors.title || undefined} aria-describedby="title-note" onChange={(e) => setTitle(e.target.value)} />
      </Field>

      <fieldset id="canaux-choix" className="flex flex-col gap-2" aria-describedby={errors.channels ? "channels-note" : undefined}>
        <legend className="pb-2 font-medium">Canaux</legend>
        {brand.channels.length === 0 ? (
          <p className="text-soft">
            {brand.name} n’a pas encore de canal.{" "}
            <Link href={`/dashboard/brands/${brand.id}#canaux`} className="text-ink underline underline-offset-4">
              Ajouter un canal
            </Link>
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {brand.channels.map((channel) => {
              const on = channel.id in versions;
              return (
                <label
                  key={channel.id}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center rounded-[10px] border px-4 font-medium transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-orange",
                    on ? "border-night bg-night text-white" : "border-control/50 bg-white hover:bg-paper"
                  )}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={on}
                    onChange={() =>
                      setVersions((all) => {
                        const { [channel.id]: current, ...rest } = all;
                        return current === undefined ? { ...all, [channel.id]: null } : rest;
                      })
                    }
                  />
                  {channelLabel(channel.type)}
                </label>
              );
            })}
          </div>
        )}
        <ErrorText id="channels-note" message={errors.channels} />
      </fieldset>

      <div className="flex flex-col gap-2">
        <Field id="body" label="Texte" hint={plural(body.length, "caractère")} error={errors.body}>
          <Textarea id="body" rows={7} maxLength={5000} value={body} aria-invalid={!!errors.body || undefined} aria-describedby="body-note" onChange={(e) => setBody(e.target.value)} />
        </Field>
        {brand.ctas.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted">Insérer</span>
            {brand.ctas.map((cta) => (
              <button
                key={cta}
                type="button"
                className="min-h-9 rounded-lg bg-white px-3 text-sm ring-1 ring-line hover:bg-paper"
                onClick={() => setBody((text) => (text.trim() ? `${text.trimEnd()}\n\n${cta}` : cta))}
              >
                {cta}
              </button>
            ))}
          </div>
        )}
      </div>

      {chosen.length > 0 && (
        <div className="flex flex-col gap-4">
          {chosen.map((channel) => {
            const own = versions[channel.id];
            const name = channelLabel(channel.type);
            const warning = limits(channel.type, own || body);
            const set = (text: string | null) => setVersions((all) => ({ ...all, [channel.id]: text }));
            return (
              <div key={channel.id} className="flex flex-col gap-2 border-t pt-4">
                {own === null ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <span className="font-medium">{name}</span> <span className="text-muted">utilise le texte commun</span>
                    </span>
                    <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => set(body)}>
                      Adapter pour {name}
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor={`v-${channel.id}`} className="font-medium">
                        Texte pour {name}
                      </label>
                      <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => set(null)}>
                        Reprendre le texte commun
                      </button>
                    </div>
                    <Textarea id={`v-${channel.id}`} rows={4} maxLength={5000} value={own} onChange={(e) => set(e.target.value)} />
                  </>
                )}
                {warning && <p className="text-sm text-orange-ink">{warning}</p>}
              </div>
            );
          })}
        </div>
      )}

      {banned.length > 0 && (
        <p role="status" className="flex items-start gap-2.5 rounded-[10px] bg-[#fff1dd] px-4 py-3">
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-orange-ink" strokeWidth={1.8} />
          <span>
            {brand.name} évite {banned.length > 1 ? "ces mots" : "ce mot"} : <strong className="font-semibold">{banned.join(", ")}</strong>
          </span>
        </p>
      )}

      <ImagePicker brandId={brand.id} value={image} onChange={setImage} />

      <fieldset>
        <legend className="pb-2 font-medium">Départ, heure de {cityOf(brand.timezone)}</legend>
        <div className="grid max-w-md grid-cols-[1.4fr_1fr] gap-3">
          <Input
            id="date"
            type="date"
            className="min-w-0"
            aria-label="Date"
            value={date}
            aria-invalid={!!errors.date || undefined}
            aria-describedby={errors.date ? "date-note" : undefined}
            onChange={(e) => setDate(e.target.value)}
          />
          <Input
            type="time"
            className="min-w-0"
            aria-label="Heure"
            value={time}
            aria-invalid={!!errors.date || undefined}
            aria-describedby={errors.date ? "date-note" : undefined}
            onChange={(e) => setTime(e.target.value)}
          />
        </div>
        <ErrorText id="date-note" message={errors.date} className="pt-1.5" />
      </fieldset>

      <Shake trigger={attempts} className="flex flex-wrap gap-3 border-t pt-6">
        <Button type="submit" disabled={!!busy}>
          {busy === "submit" ? "Envoi en cours" : "Envoyer en validation"}
        </Button>
        <Button type="button" variant="outline" disabled={!!busy} onClick={() => save(false)}>
          {busy === "save" ? "Enregistrement" : "Enregistrer le brouillon"}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" disabled={!!busy} onClick={onCancel}>
            Annuler
          </Button>
        )}
      </Shake>
    </form>
  );
}
