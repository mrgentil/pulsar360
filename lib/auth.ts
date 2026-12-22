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
export type ProfilePayload = { name?: string; accountType?: AccountType; organization?: string };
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
};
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

export async function forgotPassword(email: string) {
  return (await api.post<Ack>("/auth/forgot-password", { email })).data;
}

export async function resetPassword(token: string, password: string) {
  return (await api.post<Ack>("/auth/reset-password", { token, password })).data;
}
