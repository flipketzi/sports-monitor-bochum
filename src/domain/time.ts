/**
 * Zeit- und Datumshelfer.
 *
 * Konvention im ganzen Projekt:
 * - Ein Kalendertag ist ein ISO-String `YYYY-MM-DD` (`IsoDate`), immer als lokaler Tag
 *   in der Zeitzone der Stadt (Europe/Berlin) gemeint.
 * - Uhrzeiten innerhalb eines Tages sind Minuten seit Mitternacht (`Minutes`).
 *   Werte über 1440 sind erlaubt und bedeuten „nach Mitternacht“ (z. B. 1500 = 01:00).
 *
 * So bleibt die Domänenlogik frei von Zeitzonen- und Sommerzeitproblemen.
 */

export type IsoDate = string;
export type Minutes = number;

export const MINUTES_PER_DAY = 24 * 60;

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^([01]?\d|2[0-4]):([0-5]\d)$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function isIsoDate(value: string): value is IsoDate {
  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) return false;
  const [, y, m, d] = match.map(Number) as [number, number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function assertIsoDate(value: string): IsoDate {
  if (!isIsoDate(value)) throw new RangeError(`Ungültiges Datum: "${value}"`);
  return value;
}

function toUtcDate(date: IsoDate): Date {
  const [y, m, d] = assertIsoDate(date).split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d));
}

function fromUtcDate(date: Date): IsoDate {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return fromUtcDate(new Date(toUtcDate(date).getTime() + days * MS_PER_DAY));
}

/** Anzahl Tage von `from` bis `to` (positiv, wenn `to` später liegt). */
export function diffDays(from: IsoDate, to: IsoDate): number {
  return Math.round((toUtcDate(to).getTime() - toUtcDate(from).getTime()) / MS_PER_DAY);
}

/** ISO-Wochentag: 1 = Montag … 7 = Sonntag. */
export function isoWeekday(date: IsoDate): number {
  const day = toUtcDate(date).getUTCDay();
  return day === 0 ? 7 : day;
}

/** `"HH:MM"` → Minuten seit Mitternacht. `"24:00"` ist als Tagesende erlaubt. */
export function parseTime(value: string): Minutes {
  const match = TIME_PATTERN.exec(value.trim());
  if (!match) throw new RangeError(`Ungültige Uhrzeit: "${value}"`);
  const minutes = Number(match[1]) * 60 + Number(match[2]);
  if (minutes > MINUTES_PER_DAY) throw new RangeError(`Ungültige Uhrzeit: "${value}"`);
  return minutes;
}

/** Minuten → `"HH:MM"`; Werte ab 1440 werden auf den Folgetag umgebrochen (1500 → "01:00"). */
export function formatTime(minutes: Minutes): string {
  const normalized = ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export interface ZonedNow {
  date: IsoDate;
  minutes: Minutes;
}

/** Aktueller Kalendertag und Uhrzeit in der angegebenen Zeitzone. */
export function zonedNow(now: Date, timeZone: string): ZonedNow {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "00";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

const GERMAN_DATE = new Intl.DateTimeFormat("de-DE", {
  timeZone: "UTC",
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** `2027-01-07` → `"Do., 07.01.2027"` */
export function formatGermanDate(date: IsoDate): string {
  return GERMAN_DATE.format(toUtcDate(date));
}
