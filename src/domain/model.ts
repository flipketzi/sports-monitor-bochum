import type { IsoDate, Minutes } from "./time";

/** Halboffenes Zeitintervall [start, end) in Minuten seit Mitternacht. */
export interface TimeRange {
  start: Minutes;
  end: Minutes;
}

export interface Court {
  /** Provider-spezifische, innerhalb einer Facility eindeutige ID. */
  id: string;
  name: string;
  /** Zusatzinfo des Anbieters, z. B. "Traglufthalle". */
  description?: string;
}

export type OccupancyKind = "booking" | "blocking";

/**
 * Belegung eines Platzes. Enthält bewusst keine Freitexte oder Namen:
 * personenbezogene Daten verlassen den Provider-Adapter nie.
 */
export interface Occupancy extends TimeRange {
  courtId: string;
  kind: OccupancyKind;
}

/**
 * Normalisierter Tagesplan einer Facility – das, was jeder Provider-Adapter liefert.
 * Freie Zeiten werden daraus in der Domäne berechnet (siehe `slots.ts`).
 */
export interface DaySchedule {
  date: IsoDate;
  courts: Court[];
  /** Buchbarer Zeitraum des Tages (Öffnungszeit). */
  opening: TimeRange;
  /** Rasterweite des Buchungssystems in Minuten (z. B. 30 oder 60). */
  slotMinutes: number;
  occupancies: Occupancy[];
}

export interface CourtAvailability {
  court: Court;
  /** Zusammenhängende freie Zeitfenster, aufsteigend sortiert. */
  free: TimeRange[];
}
