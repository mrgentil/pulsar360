import type { DialPost } from "@/components/Dial";
import { ChannelType } from "@/types/brand";

/** Journée d'exemple, pour les pages publiques uniquement. */
export const DEMO_NOW = 15 + 20 / 60;

const day: [ChannelType, number, DialPost["state"]][] = [
  [ChannelType.INSTAGRAM, 7.5, "published"],
  [ChannelType.INSTAGRAM, 12.25, "published"],
  [ChannelType.INSTAGRAM, 18.5, "scheduled"],
  [ChannelType.FACEBOOK, 8, "published"],
  [ChannelType.FACEBOOK, 13, "published"],
  [ChannelType.FACEBOOK, 19, "review"],
  [ChannelType.WHATSAPP, 9, "published"],
  [ChannelType.WHATSAPP, 16.5, "scheduled"],
  [ChannelType.WHATSAPP, 20, "scheduled"],
  [ChannelType.EMAIL, 6.5, "published"],
  [ChannelType.EMAIL, 17, "scheduled"],
  [ChannelType.SMS, 10, "published"],
  [ChannelType.SMS, 18, "review"],
];

export const DEMO_POSTS: DialPost[] = day.map(([channel, hour, state]) => ({
  id: `${channel}-${hour}`,
  channel,
  hour,
  state,
}));

export const DEMO_DESCRIPTION =
  "Exemple de journée sur cinq canaux : sept publications parties, quatre validées, deux à valider.";
