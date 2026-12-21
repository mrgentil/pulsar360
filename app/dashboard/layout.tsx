import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SessionProvider } from "@/components/app/Session";
import Shell from "@/components/app/Shell";

export const metadata: Metadata = { title: "Mon espace", robots: { index: false } };

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <Shell>{children}</Shell>
    </SessionProvider>
  );
}
