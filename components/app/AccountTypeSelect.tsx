"use client";

import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { fieldClass } from "@/components/ui/input";
import { ACCOUNT_TYPES, accountType, type AccountType } from "@/lib/accountTypes";
import { cn } from "@/lib/utils";

/** Liste déroulante du type de compte, avec une ligne d'explication par choix. */
export default function AccountTypeSelect({
  id,
  value,
  onChange,
  invalid,
  describedBy,
}: {
  id: string;
  value: AccountType | null;
  onChange: (value: AccountType) => void;
  invalid?: boolean;
  describedBy?: string;
}) {
  const info = accountType(value);
  return (
    <Select.Root value={value ?? undefined} onValueChange={(v) => onChange(v as AccountType)}>
      <Select.Trigger
        id={id}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={cn(fieldClass, "flex items-center justify-between gap-3 text-left data-[placeholder]:text-muted [&_span]:font-normal")}
      >
        <Select.Value placeholder="Choisissez dans la liste" />
        <Select.Icon>
          <ChevronDown aria-hidden="true" className="size-[18px] text-soft" />
        </Select.Icon>
      </Select.Trigger>
      {info && <p className="text-sm text-soft">{info.hint}</p>}
      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={6}
          className="select-pop z-50 max-h-[min(420px,var(--radix-select-content-available-height))] w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border bg-white shadow-[0_12px_32px_-12px_rgb(6_52_84/0.25)]"
        >
          <Select.Viewport className="p-1.5">
            {ACCOUNT_TYPES.map((type) => (
              <Select.Item
                key={type.value}
                value={type.value}
                className="relative flex cursor-pointer select-none flex-col rounded-lg py-2.5 pl-3 pr-10 outline-none data-[highlighted]:bg-paper data-[state=checked]:bg-paper"
              >
                <Select.ItemText>
                  <span className="font-semibold">{type.label}</span>
                </Select.ItemText>
                <span className="text-sm text-soft">{type.hint}</span>
                <Select.ItemIndicator className="absolute right-3 top-3">
                  <Check aria-hidden="true" className="size-[18px] text-night" />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
