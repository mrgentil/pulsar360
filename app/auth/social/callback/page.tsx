import type { Metadata } from "next";
import SocialCallback from "./SocialCallback";

export const metadata: Metadata = { title: "Connexion" };

export default function SocialCallbackPage() {
  return <SocialCallback />;
}
