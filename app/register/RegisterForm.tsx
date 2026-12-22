"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import AccountTypeSelect from "@/components/app/AccountTypeSelect";
import Shake from "@/components/form/Shake";
import { useValidation } from "@/components/form/useValidation";
import AuthLayout from "@/components/site/AuthLayout";
import SocialSignIn from "@/components/site/SocialSignIn";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { accountType, type AccountType } from "@/lib/accountTypes";
import { errorMessage } from "@/lib/api";
import { register, resend } from "@/lib/auth";
import { PASSWORD_HINT } from "@/lib/password";
import { cn } from "@/lib/utils";
import { email as emailRule, maxLength, required, strongPassword } from "@/lib/validation";

type Step = "type" | "organization" | "you" | "password";
type Key = "accountType" | "organization" | "name" | "email" | "password";

const FIELDS: Record<Step, Key[]> = {
  type: ["accountType"],
  organization: ["organization"],
  you: ["name", "email"],
  password: ["password"],
};

export default function RegisterForm() {
  const [type, setType] = useState<AccountType | null>(null);
  const [step, setStep] = useState<Step>("type");
  const [direction, setDirection] = useState(1);
  const [organization, setOrganization] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");

  const info = accountType(type);
  // L'étape du nom n'existe que pour les types qui en ont un
  const steps: Step[] = ["type", ...(!info || info.organization ? (["organization"] as const) : []), "you", "password"];
  const index = steps.indexOf(step);
  const labels: Record<Step, string> = {
    type: "Profil",
    organization: info?.organization?.step ?? "Nom",
    you: "Vous",
    password: "Mot de passe",
  };

  const v = useValidation<Key>(
    { accountType: type ?? "", organization, name, email, password },
    {
      accountType: [required("Choisissez ce qui vous ressemble le plus")],
      organization: [
        ...(info?.organization?.required ? [required("Indiquez le nom de votre entreprise ou de votre marque")] : []),
        maxLength(50, "Le nom"),
      ],
      name: [required("Indiquez votre nom"), maxLength(80, "Le nom")],
      email: [required("Indiquez votre adresse e-mail"), emailRule],
      password: [required("Choisissez un mot de passe"), strongPassword],
    }
  );

  const go = (target: Step) => {
    setError("");
    setDirection(steps.indexOf(target) > index ? 1 : -1);
    setStep(target);
  };

  async function onNext(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!v.validate(FIELDS[step])) return;
    if (step !== "password") return go(steps[index + 1]);
    setLoading(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        accountType: type!,
        organization: info?.organization ? organization.trim() || undefined : undefined,
      });
      setSentTo(email.trim());
    } catch (err) {
      setError(errorMessage(err, "Le compte n’a pas pu être créé. Réessayez."));
    } finally {
      setLoading(false);
    }
  }

  async function onResend() {
    try {
      await resend(sentTo);
      toast.success("Un nouveau lien vient de partir");
    } catch (err) {
      toast.error(errorMessage(err, "L’e-mail n’a pas pu être renvoyé"));
    }
  }

  if (sentTo) {
    return (
      <AuthLayout
        title="Vérifiez vos e-mails"
        intro={
          <>
            Un lien d’activation est parti vers <strong className="font-semibold text-ink">{sentTo}</strong>. Il est
            valable 30 minutes. Pensez à regarder dans les indésirables.
          </>
        }
      >
        <Button asChild>
          <Link href="/login">Aller à la connexion</Link>
        </Button>
        <Button variant="outline" onClick={onResend}>
          Renvoyer le lien
        </Button>
      </AuthLayout>
    );
  }

  const title =
    step === "type"
      ? "Créer un compte"
      : step === "organization"
        ? info!.organization!.question
        : step === "you"
          ? "Et vous ?"
          : "Choisissez un mot de passe";

  const stepper = (
    <nav aria-label="Étapes de l’inscription">
      <ol className="flex items-start">
        {steps.map((s, i) => {
          const done = i < index;
          const current = i === index;
          return (
            <li key={s} className="relative flex flex-1 flex-col items-center gap-1.5 text-center">
              {i > 0 && (
                <span aria-hidden="true" className="absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 bg-line">
                  <motion.span
                    className="block h-full origin-left bg-orange"
                    initial={false}
                    animate={{ scaleX: i <= index ? 1 : 0 }}
                    transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
                  />
                </span>
              )}
              <button
                type="button"
                disabled={!done}
                onClick={() => go(s)}
                aria-current={current ? "step" : undefined}
                aria-label={`Étape ${i + 1} : ${labels[s]}${done ? ", terminée" : current ? ", en cours" : ""}`}
                className={cn(
                  "relative z-10 grid size-8 place-items-center rounded-full border-2 text-sm font-semibold transition-colors duration-200",
                  done && "cursor-pointer border-orange bg-orange text-ink hover:bg-orange-dark",
                  current && "border-orange bg-white text-ink",
                  !done && !current && "border-line bg-white text-muted"
                )}
              >
                {done ? <Check aria-hidden="true" className="size-4" strokeWidth={3} /> : i + 1}
              </button>
              <span className={cn("text-xs sm:text-sm", current ? "font-semibold text-ink" : "text-muted")}>{labels[s]}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );

  return (
    <AuthLayout title={title} eyebrow={stepper}>
      <form onSubmit={onNext} noValidate className="flex flex-col gap-5">
        <div className="overflow-hidden px-1 py-1 -mx-1 -my-1">
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              variants={{
                enter: (d: number) => ({ x: d * 48, opacity: 0 }),
                center: { x: 0, opacity: 1 },
                exit: (d: number) => ({ x: d * -48, opacity: 0 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
              className="flex flex-col gap-5"
            >
              {step === "type" && (
                <Field id="accountType" label="Vous êtes…" error={v.errorOf("accountType")}>
                  <AccountTypeSelect
                    id="accountType"
                    value={type}
                    onChange={setType}
                    invalid={!!v.errorOf("accountType")}
                    describedBy="accountType-note"
                  />
                </Field>
              )}

              {step === "organization" && info?.organization && (
                <Field
                  id="organization"
                  label={info.organization.required ? info.organization.label : `${info.organization.label} (facultatif)`}
                  hint={info.organization.hint}
                  error={v.errorOf("organization")}
                >
                  <Input
                    {...v.field("organization", !!info.organization.hint)}
                    autoComplete="organization"
                    autoFocus
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                  />
                </Field>
              )}

              {step === "you" && (
                <>
                  <Field id="name" label="Votre nom" error={v.errorOf("name")}>
                    <Input {...v.field("name", false)} autoComplete="name" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
                  </Field>
                  <Field id="email" label="E-mail" hint="Vous recevrez un lien pour activer votre compte" error={v.errorOf("email")}>
                    <Input
                      {...v.field("email")}
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </Field>
                </>
              )}

              {step === "password" && (
                <Field id="password" label="Mot de passe" hint={PASSWORD_HINT} error={v.errorOf("password")}>
                  <Input
                    {...v.field("password")}
                    type="password"
                    autoComplete="new-password"
                    autoFocus
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </Field>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {error && (
            <motion.p role="alert" className="text-danger" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        <Shake trigger={v.attempts} className="flex gap-3">
          {index > 0 && (
            <Button type="button" variant="outline" onClick={() => go(steps[index - 1])}>
              Retour
            </Button>
          )}
          <Button type="submit" className="grow" disabled={loading}>
            {step === "password" ? (loading ? "Création en cours" : "Créer mon compte") : "Continuer"}
          </Button>
        </Shake>
      </form>

      {step === "you" && type && <SocialSignIn intent={{ type, organization: info?.organization ? organization : undefined }} />}
      <p className="text-soft">
        Déjà un compte ?{" "}
        <Link href="/login" className="font-semibold text-ink underline underline-offset-3">
          Se connecter
        </Link>
      </p>
    </AuthLayout>
  );
}
