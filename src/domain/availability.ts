import type { Club, Facility } from "@/config/schema";
import type { ProviderId } from "@/config/sources";
import type { CourtAvailability } from "./model";
import type { IsoDate } from "./time";

/**
 * Ergebnis einer Abfrage für eine Facility.
 * - ok: aktuelle Daten
 * - stale: Abruf fehlgeschlagen, älterer Stand aus dem Cache
 * - error: Abruf fehlgeschlagen, keine Daten
 * - login-required: Anbieter zeigt die Belegung nur nach Login
 * - off-season: außerhalb der Saison (z. B. Freiplätze im Winter)
 * - unsupported: für diese Plattform gibt es (noch) keinen Adapter → nur Link
 */
export type FacilityStatus =
  "ok" | "stale" | "error" | "login-required" | "off-season" | "unsupported";

export type ClubInfo = Omit<Club, "facilities">;
export type FacilityInfo = Omit<Facility, "source"> & { provider: ProviderId };

export interface FacilityAvailability {
  facility: FacilityInfo;
  status: FacilityStatus;
  /** Deep-Link ins Buchungssystem (möglichst mit vorausgewähltem Datum), sonst Website. */
  bookingUrl?: string;
  /** `true`, wenn `bookingUrl` direkt den gewählten Tag öffnet. */
  bookingUrlHasDate: boolean;
  courts: CourtAvailability[];
  /** Rasterweite des Buchungssystems, falls bekannt. */
  slotMinutes?: number;
  /** Zeitpunkt des Datenabrufs (ISO-Zeitstempel), falls Daten vorhanden. */
  fetchedAt?: string;
}

export interface ClubAvailability {
  club: ClubInfo;
  facilities: FacilityAvailability[];
}

export interface DayAvailability {
  date: IsoDate;
  generatedAt: string;
  clubs: ClubAvailability[];
}

export function hasData(status: FacilityStatus): boolean {
  return status === "ok" || status === "stale";
}
