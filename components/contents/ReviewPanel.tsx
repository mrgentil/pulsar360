"use client";

import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { motion } from "motion/react";
import Shake from "@/components/form/Shake";
import { useValidation } from "@/components/form/useValidation";
import { Textarea } from "@/components/ui/textarea";
import { maxLength, required } from "@/lib/validation";
import { whatsappLink } from "@/lib/contents";
import CopyButton from "./CopyButton";

/** Pendant l'attente : partager le lien, ou décider soi-même quand on en a le droit. */
export default function ReviewPanel({
  brandName,
  title,
  link,
  canWrite,
  canApprove,
  busy,
  onNewLink,
  onApprove,
  onGiveBack,
}: {
  brandName: string;
  title: string;
  /** Connu seulement juste après l'envoi : le serveur n'en garde pas de copie lisible */
  link: string | null;
  canWrite: boolean;
  canApprove: boolean;
  busy: boolean;
  onNewLink: () => void;
  onApprove: () => void;
  onGiveBack: (note: string) => void;
}) {
  const [returning, setReturning] = useState(false);
  const [note, setNote] = useState("");
  const v = useValidation({ note }, { note: [required("Dites ce qu’il faut corriger"), maxLength(1000, "Le message")] });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!v.validate()) return;
    onGiveBack(note.trim());
  }

  return (
    <div className="flex flex-col gap-6">
      {canWrite && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg">Faire valider par le client</h2>
          {link ? (
            <>
              <p className="text-soft">Il ouvre le lien et répond, sans créer de compte. Le lien marche pendant 7 jours.</p>
              <div className="flex flex-wrap gap-3">
                <Button asChild>
                  <a
                    href={whatsappLink(`Bonjour, voici un contenu à valider pour ${brandName} : « ${title} »\n${link}`)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Send aria-hidden="true" />
                    Envoyer sur WhatsApp
                  </a>
                </Button>
                <CopyButton text={link} label="Copier le lien" />
              </div>
            </>
          ) : (
            <>
              <p className="text-soft">Un lien a déjà été créé. Si vous l’avez perdu, créez-en un autre : l’ancien ne marchera plus.</p>
              <Button variant="outline" className="self-start" disabled={busy} onClick={onNewLink}>
                Créer un nouveau lien
              </Button>
            </>
          )}
        </section>
      )}

      {canApprove && (
        <section className="flex flex-col gap-3 border-t pt-6">
          <h2 className="text-lg">Ou décider vous-même</h2>
          {returning ? (
            <motion.form
              onSubmit={submit}
              noValidate
              className="flex flex-col gap-3"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            >
              <Field id="note" label="Ce qu’il faut corriger" error={v.errorOf("note")}>
                <Textarea {...v.field("note", false)} rows={3} autoFocus value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
              <Shake trigger={v.attempts} className="flex flex-wrap gap-3">
                <Button type="submit" variant="night" disabled={busy}>Renvoyer</Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setReturning(false);
                    v.reset();
                  }}
                >
                  Annuler
                </Button>
              </Shake>
            </motion.form>
          ) : (
            <div className="flex flex-wrap gap-3">
              <Button variant="night" disabled={busy} onClick={onApprove}>Valider</Button>
              <Button variant="outline" disabled={busy} onClick={() => setReturning(true)}>Demander une correction</Button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
