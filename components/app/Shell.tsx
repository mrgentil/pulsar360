"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { CalendarDays, ChartNoAxesColumn, CreditCard, FileText, House, LogOut, Menu, ShieldCheck, Store, Users, X } from "lucide-react";
import { motion } from "motion/react";
import Logo from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { accountType, wordsFor } from "@/lib/accountTypes";
import { cn } from "@/lib/utils";
import Avatar from "./Avatar";
import TrialBanner from "./TrialBanner";
import BrandMark from "./BrandMark";
import { useSession } from "./Session";

const NAV = [
  { href: "/dashboard", label: "Tableau de bord", icon: House },
  { href: "/dashboard/calendar", label: "Calendrier", icon: CalendarDays },
  { href: "/dashboard/contents", label: "Contenus", icon: FileText },
  { href: "/dashboard/brands", label: "", icon: Store },
  { href: "/dashboard/team", label: "Équipe", icon: Users },
  { href: "/dashboard/abonnement", label: "Abonnement", icon: CreditCard },
];
// Administration de la plateforme
const ADMIN_NAV = [
  { href: "/dashboard/admin/abonnes", label: "Abonnés", icon: ChartNoAxesColumn },
  { href: "/dashboard/admin/paiements", label: "Paiements", icon: ShieldCheck },
];

export default function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, brands, current, selectBrand, signOut } = useSession();
  const [open, setOpen] = useState(false);
  const words = wordsFor(user.accountType);
  const type = accountType(user.accountType);
  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="border-b bg-white px-4 py-4 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto lg:border-b-0 lg:border-r lg:py-6">
        <div className="flex items-center justify-between lg:px-2">
          <Link href="/dashboard">
            <Logo />
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-expanded={open}
            aria-controls="menu"
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </Button>
        </div>

        <div id="menu" className={cn("grow flex-col gap-6 pt-6 lg:flex", open ? "flex" : "hidden")}>
          {current && (
            <div className="relative flex min-h-13 items-center gap-3 rounded-[10px] bg-paper px-3">
              <BrandMark brand={current} />
              {brands.length > 1 ? (
                <select
                  aria-label="Marque affichée"
                  value={current.id}
                  onChange={(e) => selectBrand(e.target.value)}
                  className="min-h-13 w-full min-w-0 truncate rounded-[10px] bg-transparent font-semibold"
                >
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id}>
                      {brand.name}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="truncate font-semibold">{current.name}</span>
              )}
            </div>
          )}

          <nav aria-label="Application" className="flex flex-col gap-0.5">
            {[...NAV, ...(user.role === "OWNER" ? ADMIN_NAV : [])].map(({ href, label, icon: Icon }) => {
              const active = href === "/dashboard" ? pathname === href : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-lg px-3 transition-colors",
                    active ? "bg-night font-semibold text-white" : "text-soft hover:bg-paper hover:text-ink"
                  )}
                >
                  <Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.6} />
                  {label || words.title}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto border-t pt-4">
            <Link
              href="/dashboard/profil"
              aria-current={pathname === "/dashboard/profil" ? "page" : undefined}
              className={cn(
                "mb-1 block rounded-lg px-3 py-2 transition-colors hover:bg-paper",
                pathname === "/dashboard/profil" && "bg-paper"
              )}
            >
              <span className="flex items-center gap-3">
                <Avatar user={user} className="size-9" />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{user.name || user.email}</span>
                  <span className="block truncate text-sm text-muted">
                    {type ? type.label : user.name ? user.email : "Mon profil"}
                  </span>
                </span>
              </span>
            </Link>
            <button
              type="button"
              onClick={signOut}
              className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-soft transition-colors hover:bg-paper hover:text-ink"
            >
              <LogOut aria-hidden="true" className="size-[18px]" strokeWidth={1.6} />
              Se déconnecter
            </button>
          </div>
        </div>
      </aside>

      <motion.main
        key={pathname}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
        className="mx-auto flex w-full min-w-0 max-w-[1400px] flex-col gap-6 px-4 py-6 sm:p-8"
      >
        <TrialBanner />
        {children}
      </motion.main>
    </div>
  );
}
