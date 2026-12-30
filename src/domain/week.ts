/** Wochenübersicht: pro Tag und Verein eine verdichtete Aussage („wo kann ich spielen?“). */
import type { Club, Facility } from "@/config/schema";
import { hasData, type ClubAvailability } from "./availability";
import type { AvailabilityQuery } from "./query";
import { matchesGuests, matchesKind } from "./filters";
import { addDays, type IsoDate } from "./time";

export type WeekCellState =
  /** Mindestens ein Platz hat im Zeitfenster frei. */
  | "free"
  /** Daten vorhanden, aber alles belegt. */
  | "full"
  /** Keine Daten, weil außerhalb der Saison oder nicht angebunden. */
  | "closed"
  /** Keine Daten wegen Fehler oder Login – direkt beim Verein prüfen. */
  | "unknown";

export interface WeekCell {
  state: WeekCellState;
  /** Plätze mit mindestens einem freien Zeitfenster. */
  courts: number;
  /** Beginn des frühesten freien Zeitfensters (Minuten). */
  earliest?: number;
}

/** Tage von heute bis einschließlich `daysAhead`. */
export function weekDates(today: IsoDate, daysAhead: number): IsoDate[] {
  return Array.from({ length: daysAhead + 1 }, (_, offset) => addDays(today, offset));
}

/**
 * Spalten der Übersicht: Vereine mit mindestens einer Anlage, die zu Platzart und
 * Gastfilter passt – unabhängig von den Tagesdaten, damit alle Zeilen gleich aufgebaut sind.
 */
export function weekClubs(
  clubs: readonly Club[],
  query: AvailabilityQuery,
  /** Liefert die Facility im Zeitraum überhaupt Daten (angebunden, in der Saison)? */
  hasData: (facility: Facility) => boolean = () => true,
): { live: Club[]; withoutData: Club[] } {
  const live: Club[] = [];
  const withoutData: Club[] = [];
  const byName = [...clubs].sort((a, b) => a.name.localeCompare(b.name, "de"));
  for (const club of byName) {
    const matching = club.facilities.filter((facility) => {
      const view = { facility };
      return matchesKind(view, query) && matchesGuests(view, query);
    });
    if (matching.length === 0) continue;
    (matching.some(hasData) ? live : withoutData).push(club);
  }
  return { live, withoutData };
}

/** Verdichtet einen (bereits gefilterten) Vereinseintrag eines Tages zu einer Zelle. */
export function weekCell(club: ClubAvailability | undefined): WeekCell {
  const facilities = club?.facilities ?? [];
  const withData = facilities.filter((facility) => hasData(facility.status));
  const freeCourts = withData.flatMap((facility) =>
    facility.courts.filter((court) => court.free.length > 0),
  );
  if (freeCourts.length > 0) {
    return {
      state: "free",
      courts: freeCourts.length,
      earliest: Math.min(...freeCourts.flatMap((court) => court.free.map((range) => range.start))),
    };
  }
  if (withData.length > 0) return { state: "full", courts: 0 };
  const failed = facilities.some(
    (facility) => facility.status === "error" || facility.status === "login-required",
  );
  return { state: failed ? "unknown" : "closed", courts: 0 };
}
