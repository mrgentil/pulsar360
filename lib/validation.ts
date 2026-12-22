import { isStrongPassword, PASSWORD_HINT } from "./password";

/** Une règle renvoie un message si la valeur ne convient pas. */
export type Rule = (value: string) => string | undefined;

export const required =
  (message: string): Rule =>
  (v) =>
    v.trim() ? undefined : message;

export const email: Rule = (v) =>
  !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
    ? undefined
    : "Adresse incomplète, par exemple nom@exemple.com";

export const maxLength =
  (max: number, what = "Ce champ"): Rule =>
  (v) =>
    v.trim().length > max ? `${what} est trop long : ${max} caractères au plus` : undefined;

export const minLength =
  (min: number, message: string): Rule =>
  (v) =>
    v.trim() && v.trim().length < min ? message : undefined;

export const strongPassword: Rule = (v) => (!v || isStrongPassword(v) ? undefined : PASSWORD_HINT);

export const sameAs =
  (other: () => string, message: string): Rule =>
  (v) =>
    v && v !== other() ? message : undefined;

export const url: Rule = (v) => {
  if (!v.trim()) return undefined;
  try {
    const u = new URL(v.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? undefined : "L’adresse doit commencer par https://";
  } catch {
    return "Adresse incomplète, par exemple https://exemple.com/logo.png";
  }
};

export const check = (value: string, rules: Rule[] = []) => {
  for (const rule of rules) {
    const message = rule(value);
    if (message) return message;
  }
  return undefined;
};
