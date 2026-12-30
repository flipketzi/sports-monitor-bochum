import { ProviderError } from "@/providers/errors";
import { HttpError, NetworkError, TimeoutError } from "./http/errors";

/** Ergebnis des letzten echten Abrufs einer Quelle. */
export type HealthOutcome =
  "ok" | "login-required" | "format-changed" | "out-of-range" | "unreachable" | "error";

export interface HealthEntry {
  outcome: HealthOutcome;
  /** Zeitpunkt des Abrufs (ISO-Zeitstempel). */
  checkedAt: string;
  /** Für welchen Tag abgefragt wurde. */
  date: string;
  durationMs: number;
  /** Anzahl gefundener Plätze bei Erfolg. */
  courts?: number;
  /** Technische Meldung (enthält nur URLs/Daten, nie Personendaten). */
  message?: string;
}

/** Ordnet einen Fehler einer für Menschen verständlichen Kategorie zu. */
export function classifyError(error: unknown): HealthOutcome {
  if (error instanceof ProviderError) {
    if (error.code === "login-required") return "login-required";
    if (error.code === "out-of-range") return "out-of-range";
    return "format-changed";
  }
  if (
    error instanceof HttpError ||
    error instanceof TimeoutError ||
    error instanceof NetworkError
  ) {
    return "unreachable";
  }
  return "error";
}

/**
 * Merkt sich pro Quelle (Verein/Facility) den letzten echten Abruf – Grundlage der
 * Statusseite. Cache-Treffer zählen nicht; es wird nur der jüngste Eintrag gehalten.
 */
export class SourceHealth {
  private readonly entries = new Map<string, HealthEntry>();

  static key(clubId: string, facilityId: string): string {
    return `${clubId}/${facilityId}`;
  }

  record(key: string, entry: HealthEntry): void {
    this.entries.set(key, entry);
  }

  get(key: string): HealthEntry | undefined {
    return this.entries.get(key);
  }
}
