import axios, { AxiosError } from "axios";

export const apiBaseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

export const api = axios.create({
  baseURL: apiBaseURL,
  withCredentials: true,
  headers: { Accept: "application/json" },
});

export function getAuthToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|; )token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

// Le jeton est relu à chaque requête : il suit la connexion et la déconnexion.
api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) config.headers.set("Authorization", `Bearer ${token}`);
  return config;
});

/** Message lisible pour une erreur d'API (NestJS renvoie un texte ou une liste). */
export function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof AxiosError) {
    if (!error.response) return "Le serveur ne répond pas. Vérifiez votre connexion, puis réessayez.";
    const message = error.response.data?.message;
    if (Array.isArray(message)) return message.join(" ");
    if (typeof message === "string" && error.response.status < 500) return message;
  }
  return fallback;
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof AxiosError && error.response?.status === 401;
}
