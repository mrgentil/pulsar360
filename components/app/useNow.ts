"use client";

import { useEffect, useState } from "react";
import { formatDay, inZone } from "@/lib/time";

/** Date et heure du moment à l'heure de la marque, rafraîchies en continu. */
export function useNow(timezone: string) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(timer);
  }, []);

  if (!now) return { hour: null, date: "", day: "" };
  const { date, hour } = inZone(now, timezone);
  const day = formatDay(date, { weekday: "long", day: "numeric", month: "long" });
  return { hour, date, day: day.charAt(0).toUpperCase() + day.slice(1) };
}
