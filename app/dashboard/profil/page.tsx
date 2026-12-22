"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import AccountTypeSelect from "@/components/app/AccountTypeSelect";
import FormAlert from "@/components/form/FormAlert";
import ImageUpload from "@/components/form/ImageUpload";
import Shake from "@/components/form/Shake";
import { useValidation } from "@/components/form/useValidation";
import { useSession } from "@/components/app/Session";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { accountType, type AccountType } from "@/lib/accountTypes";
import { errorMessage } from "@/lib/api";
import { removeUserImage, SOCIALS, updateProfile, uploadUserImage, type Socials } from "@/lib/auth";
import { initials } from "@/lib/utils";
import { maxLength, required, url } from "@/lib/validation";

const card = "flex flex-col gap-6 rounded-2xl border bg-white p-6 sm:p-8";

const NETWORKS: Record<(typeof SOCIALS)[number], { label: string; placeholder: string }> = {
  instagram: { label: "Instagram", placeholder: "@votrecompte" },
  facebook: { label: "Facebook", placeholder: "facebook.com/votrepage" },
  tiktok: { label: "TikTok", placeholder: "@votrecompte" },
  youtube: { label: "YouTube", placeholder: "@votrechaine" },
  linkedin: { label: "LinkedIn", placeholder: "linkedin.com/in/vous" },
  website: { label: "Site web", placeholder: "https://votresite.com" },
};

export default function ProfilePage() {
  const { user, setUser } = useSession();
  const [name, setName] = useState(user.name ?? "");
  const [type, setType] = useState<AccountType | null>(user.accountType);
  const [organization, setOrganization] = useState(user.organization ?? "");
  const [bio, setBio] = useState(user.bio ?? "");
  const [socials, setSocials] = useState<Socials>(user.socials ?? {});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const info = accountType(type);
  const agency = type === "AGENCY" || type === "FREELANCE";
  const creator = type === "CREATOR";

  const v = useValidation(
    { name, organization, bio, website: socials.website ?? "" },
    {
      name: [required("Indiquez votre nom"), maxLength(80, "Le nom")],
      organization: [maxLength(50, "Le nom")],
      bio: [maxLength(300, "La présentation")],
      website: [url, maxLength(200, "L’adresse")],
    }
  );

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const keys: ("name" | "organization" | "bio" | "website")[] = ["name"];
    if (info?.organization) keys.push("organization");
    if (creator) keys.push("bio", "website");
    if (!v.validate(keys)) return;
    setSaving(true);
    try {
      setUser(
        await updateProfile({
          name: name.trim(),
          accountType: type ?? undefined,
          organization: info?.organization ? organization.trim() : "",
          ...(creator && { bio: bio.trim(), socials }),
        })
      );
      toast.success("Profil enregistré");
    } catch (err) {
      setError(errorMessage(err, "Le profil n’a pas pu être enregistré. Réessayez."));
    } finally {
      setSaving(false);
    }
  }

  async function image(kind: "avatar" | "logo", file: File | null) {
    const value = file ? await uploadUserImage(kind, file) : (await removeUserImage(kind), null);
    setUser({ ...user, ...(kind === "avatar" ? { avatarUrl: value } : { organizationLogoUrl: value }) });
    toast.success(file ? "Image enregistrée" : "Image retirée");
  }

  return (
    <>
      <h1 className="text-[28px] leading-tight tracking-tight">Mon profil</h1>

      <div className="grid max-w-5xl items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <form onSubmit={onSubmit} noValidate className={card}>
          <h2 className="text-lg">Vos informations</h2>
          <Field id="name" label="Votre nom" error={v.errorOf("name")}>
            <Input {...v.field("name", false)} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field id="email" label="E-mail" hint="Il sert à vous connecter et à vous ajouter dans une équipe">
            <Input id="email" value={user.email} readOnly aria-describedby="email-note" className="bg-paper" />
          </Field>
          <Field id="accountType" label="Vous êtes…">
            <AccountTypeSelect id="accountType" value={type} onChange={setType} />
          </Field>
          {info?.organization && (
            <Field id="organization" label={`${info.organization.label} (facultatif)`} error={v.errorOf("organization")}>
              <Input
                {...v.field("organization", false)}
                autoComplete="organization"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
              />
            </Field>
          )}

          {creator && (
            <>
              <Field
                id="bio"
                label="Présentation (facultatif)"
                hint={`Ce que vous faites, en une ou deux phrases. ${bio.length} sur 300 caractères`}
                error={v.errorOf("bio")}
              >
                <Textarea {...v.field("bio")} rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
              </Field>
              <fieldset className="flex flex-col gap-4">
                <legend className="mb-3 font-medium">Vos réseaux (facultatif)</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  {SOCIALS.map((key) => (
                    <Field key={key} id={key === "website" ? "website" : `social-${key}`} label={NETWORKS[key].label} error={key === "website" ? v.errorOf("website") : undefined}>
                      <Input
                        {...(key === "website" ? v.field("website", false) : { id: `social-${key}` })}
                        type={key === "website" ? "url" : "text"}
                        inputMode={key === "website" ? "url" : undefined}
                        placeholder={NETWORKS[key].placeholder}
                        maxLength={key === "website" ? 200 : 100}
                        value={socials[key] ?? ""}
                        onChange={(e) => setSocials({ ...socials, [key]: e.target.value })}
                      />
                    </Field>
                  ))}
                </div>
              </fieldset>
            </>
          )}

          <FormAlert message={error} />
          <Shake trigger={v.attempts} className="self-start">
            <Button type="submit" disabled={saving}>
              {saving ? "Enregistrement" : "Enregistrer"}
            </Button>
          </Shake>
        </form>

        <div className="flex flex-col gap-6">
          <section className={card} aria-labelledby="photo-title">
            <h2 id="photo-title" className="text-lg">Votre photo</h2>
            <ImageUpload
              label="Photo de profil"
              shape="round"
              value={user.avatarUrl}
              placeholder={initials(user.name || user.email)}
              hint="Elle aide votre équipe à vous reconnaître. JPG, PNG ou WebP, 5 Mo au plus."
              onUpload={(file) => image("avatar", file)}
              onRemove={() => image("avatar", null)}
            />
          </section>

          {agency && (
            <section className={card} aria-labelledby="agency-title">
              <div>
                <h2 id="agency-title" className="text-lg">
                  {type === "AGENCY" ? "Votre agence" : "Votre activité"}
                </h2>
                <p className="mt-1.5 text-soft">
                  Avec les forfaits Pro et Agence, vos clients voient ce logo quand ils ouvrent un lien de validation.
                </p>
              </div>
              <ImageUpload
                label={type === "AGENCY" ? "Logo de l’agence" : "Votre logo"}
                value={user.organizationLogoUrl}
                placeholder={initials(user.organization || user.name || user.email)}
                onUpload={(file) => image("logo", file)}
                onRemove={() => image("logo", null)}
              />
            </section>
          )}
        </div>
      </div>
    </>
  );
}
