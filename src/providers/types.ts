import type { FacilitySource, ProviderId } from "@/config/sources";
import type { DaySchedule } from "@/domain/model";
import type { IsoDate } from "@/domain/time";
import type { Cache } from "@/server/cache";
import type { HttpClient } from "@/server/http/http-client";

/** Was ein Adapter zum Abrufen braucht. Wird vom Service injiziert (testbar). */
export interface FetchContext {
  http: HttpClient;
  /** Für langlebige Hilfsdaten des Adapters (z. B. Platzliste). */
  cache: Cache;
}

export type SourceOf<P extends ProviderId> = Extract<FacilitySource, { provider: P }>;

/**
 * Schnittstelle, die jede angebundene Buchungsplattform implementiert.
 *
 * Verträge:
 * - `fetchDay` liefert einen normalisierten Tagesplan und gibt NIE personenbezogene
 *   Daten (Namen, Freitexte) nach außen.
 * - Fehler werden als `ProviderError` (siehe `errors.ts`) oder HTTP-Fehler geworfen;
 *   der Service isoliert sie pro Facility.
 */
export interface ProviderAdapter<P extends ProviderId = ProviderId> {
  provider: P;
  fetchDay(source: SourceOf<P>, date: IsoDate, ctx: FetchContext): Promise<DaySchedule>;
  /** Deep-Link ins Buchungssystem, möglichst mit vorausgewähltem Datum. */
  bookingUrl(source: SourceOf<P>, date: IsoDate): string;
  /** Öffnet `bookingUrl` den gewünschten Tag? Sonst muss man ihn dort selbst wählen. */
  bookingUrlHasDate: boolean;
  /**
   * Optional: lädt mehrere Tage effizient vor (z. B. in einer Sitzung). Muss die Tage
   * **synchron beim Aufruf** im `ctx.cache` anmelden, damit gleichzeitige `fetchDay`-Aufrufe
   * sich anschließen, statt selbst zu laden. Fehler werden pro Tag gemeldet, nicht geworfen.
   */
  prefetchDays?(source: SourceOf<P>, dates: readonly IsoDate[], ctx: FetchContext): Promise<void>;
}

export type AdapterMap = { [P in ProviderId]?: ProviderAdapter<P> };
