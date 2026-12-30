import type { GuestAccess } from "@/config/schema";
import {
  hasData,
  type ClubAvailability,
  type DayAvailability,
  type FacilityAvailability,
  type FacilityInfo,
} from "./availability";
import type { AvailabilityQuery } from "./query";
import { clipRanges, totalDuration } from "./ranges";

/** Zugangsarten, die ein Nichtmitglied ohne Begleitung nutzen kann (bzw. könnte). */
const GUEST_BOOKABLE: ReadonlySet<GuestAccess> = new Set(["yes", "unknown"]);

/** Was die Filter von einer Facility brauchen (auch ohne Tagesdaten nutzbar). */
type Filterable = { facility: Pick<FacilityInfo, "kind" | "guests"> };

export function matchesKind(facility: Filterable, query: AvailabilityQuery): boolean {
  return query.kind === "all" || facility.facility.kind === query.kind;
}

export function matchesGuests(facility: Filterable, query: AvailabilityQuery): boolean {
  return query.guests === "all" || GUEST_BOOKABLE.has(facility.facility.guests.access);
}

/** Wendet Zeitfenster und Mindestdauer auf die freien Zeiten einer Facility an. */
export function filterFreeTimes(
  facility: FacilityAvailability,
  query: AvailabilityQuery,
): FacilityAvailability {
  const window = { start: query.fromHour * 60, end: query.toHour * 60 };
  const courts = facility.courts
    .map((entry) => ({
      ...entry,
      free: clipRanges(entry.free, window).filter(
        (range) => range.end - range.start >= query.minDuration,
      ),
    }))
    .filter((entry) => entry.free.length > 0);
  return { ...facility, courts };
}

export function freeMinutes(facility: FacilityAvailability): number {
  return facility.courts.reduce((sum, entry) => sum + totalDuration(entry.free), 0);
}

export function clubFreeMinutes(club: ClubAvailability): number {
  return club.facilities.reduce((sum, facility) => sum + freeMinutes(facility), 0);
}

/**
 * Filtert und sortiert das Tagesergebnis für die Anzeige:
 * Vereine mit den meisten freien Minuten zuerst, danach alphabetisch.
 * Facilities ohne Daten (Fehler, Saisonpause, Link) bleiben sichtbar, damit der
 * Nutzer weiß, warum dort nichts angezeigt wird.
 */
export function applyQuery(day: DayAvailability, query: AvailabilityQuery): DayAvailability {
  const clubs = day.clubs
    .map((club) => ({
      ...club,
      facilities: club.facilities
        .filter((facility) => matchesKind(facility, query) && matchesGuests(facility, query))
        .map((facility) =>
          hasData(facility.status) ? filterFreeTimes(facility, query) : facility,
        ),
    }))
    .filter((club) => club.facilities.length > 0)
    .sort(
      (a, b) =>
        clubFreeMinutes(b) - clubFreeMinutes(a) || a.club.name.localeCompare(b.club.name, "de"),
    );
  return { ...day, clubs };
}
