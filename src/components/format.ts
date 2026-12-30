/** Anzeigetexte und Formatierung für die Oberfläche (rein, ohne React → leicht testbar). */
import type { GuestAccess } from "@/config/schema";
import type { FacilityStatus } from "@/domain/availability";
import type { TimeRange } from "@/domain/model";
import { addDays, diffDays, formatGermanDate, formatTime, type IsoDate } from "@/domain/time";

export function formatRange(range: TimeRange): string {
  return `${formatTime(range.start)}–${formatTime(range.end)}`;
}

/** 30 → "30 min", 60 → "1 h", 90 → "1,5 h" */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  return `${String(minutes / 60).replace(".", ",")} h`;
}

/** Uhrzeit eines ISO-Zeitstempels in der Zeitzone der Stadt, z. B. "18:05". */
export function formatClock(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("de-DE", { timeZone, hour: "2-digit", minute: "2-digit" }).format(
    new Date(iso),
  );
}

/** "Heute", "Morgen" oder z. B. "Sa., 09.01.2027" */
export function relativeDayLabel(date: IsoDate, today: IsoDate): string {
  const offset = diffDays(today, date);
  if (offset === 0) return "Heute";
  if (offset === 1) return "Morgen";
  return formatGermanDate(date);
}

/** Kurzform für Tabellen: "Heute", "Morgen" oder z. B. "Sa. 09.01." */
export function shortDayLabel(date: IsoDate, today: IsoDate): string {
  const offset = diffDays(today, date);
  if (offset === 0) return "Heute";
  if (offset === 1) return "Morgen";
  const [weekday, rest] = formatGermanDate(date).split(", ");
  return `${weekday} ${rest!.slice(0, 6)}`;
}

export function dateOptions(today: IsoDate, days: number): { value: IsoDate; label: string }[] {
  return Array.from({ length: days + 1 }, (_, offset) => {
    const value = addDays(today, offset);
    return { value, label: relativeDayLabel(value, today) };
  });
}

/** Anzeigenamen der Buchungsplattformen. */
export const PROVIDER_LABELS: Record<string, string> = {
  ebusy: "eBuSy",
  bookandplay: "Book&Play",
  activecourt: "Active-Court",
  tennisclubnet: "tennis-club.net",
  manual: "ohne Online-Buchung",
};

/** `{ from: "04-01", to: "10-31" }` → "01.04.–31.10." */
export function formatSeason(season: { from: string; to: string }): string {
  const day = (value: string) => `${value.slice(3)}.${value.slice(0, 2)}.`;
  return `${day(season.from)}–${day(season.to)}`;
}

export const KIND_LABELS = { all: "Alle", indoor: "Halle", outdoor: "Draußen" } as const;

export const GUEST_LABELS: Record<GuestAccess, string> = {
  yes: "Gäste willkommen",
  "with-member": "Nur mit Mitglied",
  no: "Nur Mitglieder",
  unknown: "Gastregel unklar",
};

/** Erklärung für Facilities ohne freie Zeiten; `undefined` = keine Meldung nötig. */
export function statusMessage(status: FacilityStatus, hasFreeTimes: boolean): string | undefined {
  switch (status) {
    case "ok":
      return hasFreeTimes ? undefined : "Keine freien Zeiten im gewählten Zeitraum.";
    case "stale":
      return "Aktualisierung fehlgeschlagen – angezeigt wird der letzte bekannte Stand.";
    case "error":
      return "Belegung konnte gerade nicht geladen werden. Bitte direkt beim Verein prüfen.";
    case "login-required":
      return "Der Verein zeigt die Belegung nur nach Login.";
    case "off-season":
      return "Außerhalb der Saison – für diesen Tag keine Buchung.";
    case "unsupported":
      return "Belegung noch nicht automatisch abrufbar – bitte direkt beim Verein schauen.";
  }
}
