import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import MotionProvider from "@/components/MotionProvider";
import ToasterProvider from "@/components/toaster-provider";
import "./globals.css";

const albert = localFont({
  src: "./fonts/AlbertSans.woff2",
  weight: "100 900",
  variable: "--font-albert",
  display: "swap",
});

const title = "Pulsar360 : toutes les publications de vos marques sur un seul cadran";
const description =
  "Instagram, Facebook, WhatsApp, e-mail et SMS : planifiez, faites valider et suivez les publications de vos marques.";

export const metadata: Metadata = {
  title: { default: title, template: "%s | Pulsar360" },
  description,
  openGraph: { title, description, locale: "fr_FR", type: "website" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" data-scroll-behavior="smooth" className={albert.variable}>
      <body className="font-sans">
        <MotionProvider>{children}</MotionProvider>
        <ToasterProvider />
      </body>
    </html>
  );
}
