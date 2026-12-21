/**
 * Les dates sont enregistrées en temps universel et toujours montrées à l'heure de la marque,
 * même si la personne qui regarde est dans un autre pays.
 */
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(timezone: string) {
  let format = formatters.get(timezone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    formatters.set(timezone, format);
  }
  return format;
}

export type Zoned = { date: string; time: string; hour: number };

/** Date « 2026-12-21 », heure « 18:30 » et heure décimale 18.5 dans le fuseau donné. */
export function inZone(value: string | Date, timezone: string): Zoned {
  const parts = Object.fromEntries(formatter(timezone).formatToParts(new Date(value)).map((p) => [p.type, p.value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
    hour: Number(parts.hour) + Number(parts.minute) / 60,
  };
}

function offset(utc: number, timezone: string) {
  const { date, time } = inZone(new Date(utc), timezone);
  return Date.parse(`${date}T${time}:00Z`) - Math.floor(utc / 60_000) * 60_000;
}

/** Instant exact d'une date et d'une heure lues dans le fuseau de la marque. */
export function toUTC(date: string, time: string, timezone: string): Date {
  const wall = Date.parse(`${date}T${time}:00Z`);
  const first = wall - offset(wall, timezone);
  // Second passage : autour d'un changement d'heure, le décalage peut différer
  return new Date(wall - offset(first, timezone));
}

const DAY = 86_400_000;
const asDay = (date: string) => new Date(`${date}T12:00:00Z`);

export const addDays = (date: string, days: number) =>
  new Date(asDay(date).getTime() + days * DAY).toISOString().slice(0, 10);

/** Le lundi de la semaine */
export const weekStart = (date: string) => addDays(date, -((asDay(date).getUTCDay() + 6) % 7));

export const isDate = (value: string | null): value is string =>
  !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(asDay(value).getTime());

export const formatDay = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("fr-FR", { ...options, timeZone: "UTC" }).format(asDay(date));

/** « lundi 21 décembre à 18:30 » */
export function formatMoment(value: string, timezone: string) {
  const { date, time } = inZone(value, timezone);
  return `${formatDay(date, { weekday: "long", day: "numeric", month: "long" })} à ${time}`;
}

/** « 21 déc. à 18:30 » */
export function formatShort(value: string, timezone: string) {
  const { date, time } = inZone(value, timezone);
  return `${formatDay(date, { day: "numeric", month: "short" })} à ${time}`;
}
