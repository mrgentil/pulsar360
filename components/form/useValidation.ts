"use client";

import { useCallback, useState } from "react";
import { check, type Rule } from "@/lib/validation";

/**
 * Vérifie chaque champ quand on le quitte, puis à chaque frappe une fois signalé.
 * Les ids des champs sont les clés : la première erreur reçoit le focus.
 */
export function useValidation<K extends string>(values: Record<K, string>, rules: Partial<Record<K, Rule[]>>) {
  const [touched, setTouched] = useState<Partial<Record<K, boolean>>>({});
  const [attempts, setAttempts] = useState(0);

  const errorOf = (key: K) => (touched[key] ? check(values[key] ?? "", rules[key]) : undefined);

  const touch = useCallback((key: K) => setTouched((t) => (t[key] ? t : { ...t, [key]: true })), []);

  /** Marque les champs, renvoie vrai s'ils sont bons, sinon place le focus sur le premier faux. */
  const validate = (keys: K[] = Object.keys(rules) as K[]) => {
    setTouched((t) => ({ ...t, ...Object.fromEntries(keys.map((k) => [k, true])) }));
    const bad = keys.find((k) => check(values[k] ?? "", rules[k]));
    if (bad) {
      setAttempts((n) => n + 1);
      requestAnimationFrame(() => document.getElementById(bad)?.focus());
      return false;
    }
    return true;
  };

  const reset = useCallback(() => setTouched({}), []);

  /** À étaler sur le contrôle : id, onBlur et liens d'accessibilité. */
  const field = (key: K, hasNote = true) => {
    const error = errorOf(key);
    return {
      id: key,
      onBlur: () => {
        if (values[key]) touch(key);
      },
      "aria-invalid": error ? true : undefined,
      "aria-describedby": hasNote || error ? `${key}-note` : undefined,
    };
  };

  return { errorOf, field, validate, touch, reset, attempts };
}
