"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import ImageUpload from "@/components/form/ImageUpload";
import Shake from "@/components/form/Shake";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { fieldClass, Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { LOCALES, TIMEZONES } from "@/lib/labels";
import { brandsAPI } from "@/lib/api/brands";
import { initials } from "@/lib/utils";
import type { Brand, BrandSummary, CreateBrandData } from "@/types/brand";
import WordList from "./WordList";

const color = z.string().regex(/^#[0-9a-f]{6}$/i, "Format attendu : #063454").or(z.literal(""));

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Indiquez un nom")
    .min(2, "Le nom doit faire au moins 2 caractères")
    .max(50, "Le nom est trop long : 50 caractères au plus"),
  slug: z
    .string()
    .min(2, "L’identifiant doit faire au moins 2 caractères")
    .max(30, "L’identifiant est trop long : 30 caractères au plus")
    .regex(/^[a-z0-9-]+$/, "Lettres minuscules, chiffres et tirets uniquement, sans espace ni accent"),
  description: z.string().max(500, "La description est trop longue : 500 caractères au plus"),
  tone: z.string().max(200, "Le ton est trop long : 200 caractères au plus"),
  primaryColor: color,
  secondaryColor: color,
  locale: z.string(),
  timezone: z.string(),
});

type Values = z.infer<typeof schema>;

const slugify = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 30)
    .replace(/^-|-$/g, "");

export default function BrandForm({
  brand,
  submitLabel = "Créer la marque",
  onSubmit,
  onLogoChange,
  onCancel,
}: {
  brand?: Brand | BrandSummary;
  /** Texte du bouton en création */
  submitLabel?: string;
  /** En modification, le slug est à ignorer : l'API le refuse. En création, le logo choisi suit. */
  onSubmit: (data: CreateBrandData, logo?: File) => Promise<void>;
  /** En modification, le logo part dès qu'il est choisi */
  onLogoChange?: () => Promise<void>;
  onCancel: () => void;
}) {
  const [ctas, setCtas] = useState(brand?.ctas ?? []);
  const [forbidden, setForbidden] = useState(brand?.forbidden ?? []);
  const [attempts, setAttempts] = useState(0);
  const [logo, setLogo] = useState<string | null>(brand?.logoUrl ?? null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<Values>({
    // Vérifié en quittant le champ, puis à chaque frappe
    mode: "onTouched",
    resolver: zodResolver(schema),
    defaultValues: {
      name: brand?.name ?? "",
      slug: brand?.slug || slugify(brand?.name ?? ""),
      description: brand?.description ?? "",
      tone: brand?.tone ?? "",
      primaryColor: brand?.primaryColor ?? "",
      secondaryColor: brand?.secondaryColor ?? "",
      locale: brand?.locale ?? "fr",
      timezone: brand?.timezone ?? "Africa/Kinshasa",
    },
  });

  const submit = handleSubmit(async (values) => {
    await onSubmit({
      ...values,
      // null efface un champ vidé, au lieu de garder l'ancienne valeur
      description: values.description.trim() || null,
      tone: values.tone.trim() || null,
      primaryColor: values.primaryColor || null,
      secondaryColor: values.secondaryColor || null,
      ctas,
      forbidden,
    }, logoFile ?? undefined);
  }, () => setAttempts((n) => n + 1));

  const nameField = register("name", {
    onChange: (e) => {
      if (!brand && !dirtyFields.slug) setValue("slug", slugify(e.target.value));
    },
  });
  const note = (name: keyof Values) => ({ "aria-invalid": !!errors[name], "aria-describedby": `${name}-note` });
  const timezones = TIMEZONES.some((t) => t.value === brand?.timezone || !brand)
    ? TIMEZONES
    : [...TIMEZONES, { value: brand!.timezone, label: brand!.timezone }];

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="name" label="Nom" error={errors.name?.message}>
          <Input id="name" {...nameField} {...note("name")} />
        </Field>
        {!brand && (
          <Field id="slug" label="Identifiant" hint="Définitif après la création" error={errors.slug?.message}>
            <Input id="slug" {...register("slug")} {...note("slug")} />
          </Field>
        )}
      </div>
      <Field id="description" label="Description" error={errors.description?.message}>
        <Textarea id="description" rows={2} {...register("description")} {...note("description")} />
      </Field>
      <Field id="tone" label="Ton" hint="Par exemple : chaleureux, direct, tutoiement" error={errors.tone?.message}>
        <Input id="tone" {...register("tone")} {...note("tone")} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="ctas" label="Appels à l’action">
          <WordList id="ctas" words={ctas} onChange={setCtas} placeholder="Passe en boutique" />
        </Field>
        <Field id="forbidden" label="Mots interdits">
          <WordList id="forbidden" words={forbidden} onChange={setForbidden} placeholder="gratuit" />
        </Field>
      </div>
      {brand ? (
        <ImageUpload
          label="Logo"
          value={logo}
          placeholder={initials(watch("name") || brand.name)}
          onUpload={async (file) => {
            setLogo(await brandsAPI.setLogo(brand.id, file));
            await onLogoChange?.();
          }}
          onRemove={async () => {
            await brandsAPI.clearLogo(brand.id);
            setLogo(null);
            await onLogoChange?.();
          }}
        />
      ) : (
        <ImageUpload label="Logo (facultatif)" value={null} placeholder={initials(watch("name") || "?")} onPick={setLogoFile} />
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        {(["primaryColor", "secondaryColor"] as const).map((name) => {
          const value = watch(name);
          return (
            <Field
              key={name}
              id={name}
              label={name === "primaryColor" ? "Couleur principale" : "Couleur secondaire"}
              error={errors[name]?.message}
            >
              <div className="flex gap-2">
                <input
                  type="color"
                  aria-label={name === "primaryColor" ? "Choisir la couleur principale" : "Choisir la couleur secondaire"}
                  className="size-12 shrink-0 cursor-pointer rounded-[10px] border border-control bg-white p-1.5"
                  value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#ffffff"}
                  onChange={(e) => setValue(name, e.target.value, { shouldValidate: true, shouldDirty: true })}
                />
                <Input id={name} placeholder="#063454" {...register(name)} {...note(name)} />
              </div>
            </Field>
          );
        })}
        <Field id="locale" label="Langue">
          <select id="locale" className={fieldClass} {...register("locale")}>
            {LOCALES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </Field>
        <Field id="timezone" label="Fuseau horaire">
          <select id="timezone" className={fieldClass} {...register("timezone")}>
            {timezones.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Shake trigger={attempts} className="flex flex-wrap justify-end gap-3 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Annuler
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {brand ? "Enregistrer" : isSubmitting ? "Création en cours" : submitLabel}
        </Button>
      </Shake>
    </form>
  );
}
