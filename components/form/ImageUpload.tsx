"use client";

import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { imageProblem, imageURL, MAX_IMAGE_MB } from "@/lib/image";
import { cn } from "@/lib/utils";
import ErrorText from "./ErrorText";

/**
 * Choix d'une image par clic ou glisser-déposer, avec aperçu.
 * Avec onUpload, l'image part tout de suite ; sans, elle est gardée pour plus tard (onPick).
 */
export default function ImageUpload({
  label,
  hint,
  value,
  shape = "square",
  placeholder,
  onUpload,
  onRemove,
  onPick,
}: {
  label: string;
  hint?: string;
  /** Adresse actuelle, relative (/media/…) ou complète */
  value: string | null;
  shape?: "square" | "round";
  /** Ce qui s'affiche sans image : initiales, par exemple */
  placeholder?: React.ReactNode;
  onUpload?: (file: File) => Promise<void>;
  onRemove?: () => Promise<void>;
  onPick?: (file: File | null) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const [local, setLocal] = useState<string | null>(null);

  // Aperçu d'un fichier gardé pour plus tard, libéré ensuite
  useEffect(() => () => void (local && URL.revokeObjectURL(local)), [local]);

  const shown = local ?? imageURL(value);

  async function take(file: File | undefined) {
    if (!file) return;
    setError("");
    const problem = imageProblem(file);
    if (problem) return setError(problem);
    if (!onUpload) {
      setLocal(URL.createObjectURL(file));
      onPick?.(file);
      return;
    }
    setBusy(true);
    try {
      await onUpload(file);
    } catch (err) {
      setError(errorMessage(err, "L’image n’a pas pu être envoyée. Réessayez."));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function remove() {
    setError("");
    if (local) {
      setLocal(null);
      onPick?.(null);
      return;
    }
    if (!onRemove) return;
    setBusy(true);
    try {
      await onRemove();
    } catch (err) {
      setError(errorMessage(err, "L’image n’a pas pu être retirée"));
    } finally {
      setBusy(false);
    }
  }

  function drop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    take(e.dataTransfer.files?.[0]);
  }

  return (
    <div className="flex flex-col gap-2">
      <span id={`${id}-label`} className="font-medium">
        {label}
      </span>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
        className={cn(
          "flex flex-wrap items-center gap-4 rounded-xl border border-dashed p-3 transition-colors",
          over ? "border-orange bg-orange/5" : "border-control/50"
        )}
      >
        <div
          className={cn(
            "relative grid size-20 shrink-0 place-items-center overflow-hidden border bg-paper text-xl font-semibold text-night",
            shape === "round" ? "rounded-full" : "rounded-xl"
          )}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {shown ? (
              <motion.img
                key={shown}
                src={shown}
                alt=""
                referrerPolicy="no-referrer"
                className={cn("absolute inset-0 size-full", shape === "round" ? "object-cover" : "object-contain bg-white p-1.5")}
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
              />
            ) : (
              <motion.span key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {placeholder ?? <ImagePlus aria-hidden="true" className="size-6 text-muted" strokeWidth={1.6} />}
              </motion.span>
            )}
          </AnimatePresence>
          {busy && (
            <span className="absolute inset-0 grid place-items-center bg-white/70">
              <Loader2 aria-hidden="true" className="size-5 animate-spin text-night" />
            </span>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <input
              ref={input}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => take(e.target.files?.[0])}
            />
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              aria-describedby={`${id}-note`}
              aria-labelledby={`${id}-label ${id}-action`}
              onClick={() => input.current?.click()}
            >
              <ImagePlus aria-hidden="true" />
              <span id={`${id}-action`}>{busy ? "Envoi en cours" : shown ? "Changer" : "Choisir une image"}</span>
            </Button>
            {shown && (onRemove || local) && (
              <Button type="button" variant="ghost" disabled={busy} onClick={remove}>
                <Trash2 aria-hidden="true" />
                Retirer
              </Button>
            )}
          </div>
          <p id={`${id}-note`} className="text-sm text-muted">
            {hint ?? `JPG, PNG ou WebP, ${MAX_IMAGE_MB} Mo au plus. Vous pouvez aussi glisser l’image ici.`}
          </p>
        </div>
      </div>
      <ErrorText message={error} />
    </div>
  );
}
