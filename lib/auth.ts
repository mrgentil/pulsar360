"use client";

import type { AccountType } from "./accountTypes";
import { api, getAuthToken } from "./api";

export type RegisterPayload = {
  email: string;
  password: string;
  name: string;
  accountType: AccountType;
  organization?: string;
};
export type ProfilePayload = {
  name?: string;
  accountType?: AccountType;
  organization?: string;
  bio?: string;
  socials?: Socials;
};
export type LoginPayload = { email: string; password: string };
export type CurrentUser = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  isEmailVerified: boolean;
  avatarUrl: string | null;
  accountType: AccountType | null;
  organization: string | null;
  organizationLogoUrl: string | null;
  bio: string | null;
  socials: Socials | null;
  /** Essai, forfait payé, lecture seule ou administrateur */
  access?: Access;
};
export type Access = {
  status: "admin" | "paid" | "trial" | "expired";
  plan: { id: "FREE" | "CREATOR" | "PRO" | "AGENCY"; label: string };
  until: string | null;
  trialEndsAt: string;
  trialDays: number;
  /** Lecture seule : fin de l'essai ou d'un forfait payé, et ce dernier forfait */
  ended?: "trial" | "plan";
  endedAt?: string;
  lastPlan?: { id: "FREE" | "CREATOR" | "PRO" | "AGENCY"; label: string };
};
export const SOCIALS = ["instagram", "facebook", "tiktok", "youtube", "linkedin", "website"] as const;
export type Socials = Partial<Record<(typeof SOCIALS)[number], string>>;
type Ack = { ok: boolean; message: string };

export function saveToken(token: string) {
  // Cookie lisible par JavaScript : à passer en HttpOnly avec le chantier sécurité.
  const maxAge = 7 * 24 * 60 * 60;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `token=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

export function logout() {
  // Ferme aussi la session côté serveur ; sans réponse, le cookie est effacé quand même
  const token = getAuthToken();
  if (token) {
    // En-tête posé ici : la requête part après l'effacement du cookie
    api.post("/auth/logout", null, { headers: { Authorization: `Bearer ${token}` } }).catch(() => undefined);
  }
  document.cookie = "token=; Path=/; Max-Age=0; SameSite=Lax";
}

/** N'accepte qu'un chemin interne, jamais une adresse externe. */
export function safeNext(next: string | null): string {
  return next && /^\/(?![/\\])/.test(next) ? next : "/dashboard";
}

export async function register(payload: RegisterPayload) {
  return (await api.post<Ack>("/auth/register", payload)).data;
}

export async function login(payload: LoginPayload) {
  const { data } = await api.post<{ token: string }>("/auth/login", payload);
  saveToken(data.token);
}

export async function resend(email: string) {
  return (await api.post<Ack>("/auth/resend", { email })).data;
}

export async function verifyEmail(token: string) {
  return (await api.get<Ack>("/auth/verify-email", { params: { token } })).data;
}

export async function getMe() {
  return (await api.get<{ user: CurrentUser }>("/auth/me")).data.user;
}

export async function updateProfile(payload: ProfilePayload) {
  return (await api.patch<{ user: CurrentUser }>("/auth/me", payload)).data.user;
}

/** Premier choix du type de compte : crée l'espace d'une entreprise ou d'un créateur. */
export async function onboarding(payload: { accountType: AccountType; organization?: string }) {
  return (await api.post<{ user: CurrentUser }>("/auth/onboarding", payload)).data.user;
}

/** Photo de la personne ou logo de son agence. Renvoie la nouvelle adresse. */
export async function uploadUserImage(kind: "avatar" | "logo", file: File) {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post<{ avatarUrl?: string; organizationLogoUrl?: string }>(`/auth/me/${kind}`, form);
  return (kind === "avatar" ? data.avatarUrl : data.organizationLogoUrl) ?? null;
}

export async function removeUserImage(kind: "avatar" | "logo") {
  await api.delete(`/auth/me/${kind}`);
}

export async function forgotPassword(email: string) {
  return (await api.post<Ack>("/auth/forgot-password", { email })).data;
}

export async function resetPassword(token: string, password: string) {
  return (await api.post<Ack>("/auth/reset-password", { token, password })).data;
}
