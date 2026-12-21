"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { contentsAPI, mediaURL } from "@/lib/api/contents";

type Picture = { id: string; url: string } | null;
const MAX_MB = 5;

export default function ImagePicker({
  brandId,
  value,
  onChange,
}: {
  brandId: string;
  value: Picture;
  onChange: (image: Picture) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pick(file: File | undefined) {
    if (!file) return;
    setError("");
    if (file.size > MAX_MB * 1024 * 1024) return setError(`Image trop lourde : ${MAX_MB} Mo au plus`);
    setBusy(true);
    try {
      onChange(await contentsAPI.addImage(brandId, file));
    } catch (err) {
      setError(errorMessage(err, "L’image n’a pas pu être ajoutée"));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="font-medium">Image</span>
      {value && (
        <Image
          src={mediaURL(value.url)}
          alt="Image choisie"
          width={480}
          height={480}
          className="h-auto max-h-64 w-full rounded-xl bg-paper object-contain"
        />
      )}
      <div className="flex flex-wrap gap-3">
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label="Choisir une image"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => pick(e.target.files?.[0])}
        />
        <Button type="button" variant="outline" disabled={busy} onClick={() => input.current?.click()}>
          <ImagePlus aria-hidden="true" />
          {busy ? "Envoi en cours" : value ? "Changer l’image" : "Ajouter une image"}
        </Button>
        {value && (
          <Button type="button" variant="ghost" onClick={() => onChange(null)}>
            Retirer
          </Button>
        )}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-danger">{error}</p>
      ) : (
        <p className="text-sm text-muted">JPG, PNG ou WebP, {MAX_MB} Mo au plus</p>
      )}
    </div>
  );
}
