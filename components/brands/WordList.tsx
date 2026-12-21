"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Liste de mots courts : ajout au clavier ou au bouton, retrait un par un. */
export default function WordList({
  id,
  words,
  onChange,
  placeholder,
}: {
  id: string;
  words: string[];
  onChange: (words: string[]) => void;
  placeholder: string;
}) {
  const [draft, setDraft] = useState("");

  function add() {
    const word = draft.trim();
    if (word && !words.includes(word)) onChange([...words, word]);
    setDraft("");
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input
          id={id}
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <Button variant="outline" type="button" className="size-12 shrink-0 px-0" aria-label="Ajouter" onClick={add}>
          <Plus aria-hidden="true" />
        </Button>
      </div>
      {words.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {words.map((word) => (
            <li key={word} className="flex items-center rounded-lg bg-paper pl-3">
              {word}
              <button
                type="button"
                aria-label={`Retirer ${word}`}
                className="grid size-9 place-items-center rounded-lg text-muted hover:text-ink"
                onClick={() => onChange(words.filter((w) => w !== word))}
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
