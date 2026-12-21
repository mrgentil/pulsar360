import { ChannelType, Role } from "@/types/brand";

export const ROLES: Record<Role, { label: string; can: string }> = {
  [Role.OWNER]: { label: "Propriétaire", can: "Gère la marque et ses accès" },
  [Role.ADMIN]: { label: "Administrateur", can: "Ajoute les canaux et l’équipe" },
  [Role.EDITOR]: { label: "Éditeur", can: "Rédige et programme" },
  [Role.VIEWER]: { label: "Lecteur", can: "Consulte, idéal pour un client" },
};

// Du cercle extérieur au cercle intérieur du cadran
export const CHANNELS: { type: ChannelType; label: string; provider: string }[] = [
  { type: ChannelType.INSTAGRAM, label: "Instagram", provider: "meta" },
  { type: ChannelType.FACEBOOK, label: "Facebook", provider: "meta" },
  { type: ChannelType.WHATSAPP, label: "WhatsApp", provider: "twilio" },
  { type: ChannelType.EMAIL, label: "E-mail", provider: "mailgun" },
  { type: ChannelType.SMS, label: "SMS", provider: "twilio" },
];

export const channelLabel = (type: ChannelType) =>
  CHANNELS.find((c) => c.type === type)?.label ?? type;

export function channelStatus(status: string) {
  if (status === "connected") return "Connecté";
  if (status === "error") return "Accès expiré";
  return "Publication à la main";
}

export const LOCALES = [
  { value: "fr", label: "Français" },
  { value: "en", label: "Anglais" },
  { value: "es", label: "Espagnol" },
  { value: "de", label: "Allemand" },
];

export const TIMEZONES = [
  { value: "Africa/Kinshasa", label: "Kinshasa" },
  { value: "Africa/Lubumbashi", label: "Lubumbashi" },
  { value: "Europe/Paris", label: "Paris" },
  { value: "America/New_York", label: "New York" },
  { value: "America/Edmonton", label: "Edmonton" },
  { value: "Asia/Tokyo", label: "Tokyo" },
];

export const cityOf = (timezone: string) =>
  TIMEZONES.find((t) => t.value === timezone)?.label ??
  (timezone.split("/").pop() ?? timezone).replace(/_/g, " ");
