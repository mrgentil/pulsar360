"use client";

import { AxiosError } from "axios";
import { toast } from "sonner";
import { errorMessage } from "./api";

/** La limite du forfait est atteinte : l'API répond 403 avec error = PLAN_LIMIT. */
export const isPlanLimit = (error: unknown) =>
  error instanceof AxiosError && error.response?.status === 403 && error.response.data?.error === "PLAN_LIMIT";

/** Message d'erreur ; pour une limite de forfait, un bouton mène à l'abonnement. */
export function notifyError(error: unknown, fallback: string) {
  const message = errorMessage(error, fallback);
  if (isPlanLimit(error)) {
    toast.error(message, {
      duration: 10_000,
      action: { label: "Voir les forfaits", onClick: () => window.location.assign("/dashboard/abonnement") },
    });
  } else {
    toast.error(message);
  }
}
