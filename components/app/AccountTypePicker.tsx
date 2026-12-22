"use client";

import { Check } from "lucide-react";
import { ACCOUNT_TYPES, type AccountType } from "@/lib/accountTypes";
import { cn } from "@/lib/utils";

/** Liste de choix du type de compte. Une carte par type, utilisable au clavier. */
export default function AccountTypePicker({
  value,
  onChange,
  legend,
  columns = false,
}: {
  value: AccountType | null;
  onChange: (value: AccountType) => void;
  legend: string;
  /** Deux colonnes sur les écrans larges */
  columns?: boolean;
}) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 font-semibold">{legend}</legend>
      <div className={cn("grid gap-2", columns && "sm:grid-cols-2")}>
        {ACCOUNT_TYPES.map((type) => {
          const checked = value === type.value;
          return (
            <label
              key={type.value}
              className={cn(
                "relative flex cursor-pointer items-start gap-3 rounded-xl border bg-white p-4 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-orange",
                checked ? "border-night bg-paper" : "hover:bg-paper"
              )}
            >
              <input
                type="radio"
                name="accountType"
                value={type.value}
                checked={checked}
                onChange={() => onChange(type.value)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border",
                  checked ? "border-night bg-night text-white" : "border-control bg-white"
                )}
              >
                {checked && <Check className="size-3.5" strokeWidth={2.5} />}
              </span>
              <span className="min-w-0">
                <span className="block font-semibold">{type.label}</span>
                <span className="block text-sm text-soft">{type.hint}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
