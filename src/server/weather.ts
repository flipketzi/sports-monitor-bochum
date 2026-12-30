import { z } from "zod";
import type { GeoPoint } from "@/config/schema";
import type { IsoDate } from "@/domain/time";
import type { RainHour } from "@/domain/weather";
import type { Cache } from "./cache";
import type { HttpClient } from "./http/http-client";
import type { Logger } from "./logger";

const FORECAST_TTL_MS = 60 * 60 * 1000;
const FORECAST_DAYS = 16;

const responseSchema = z.object({
  hourly: z.object({
    time: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)),
    precipitation_probability: z.array(z.number().nullable()),
    precipitation: z.array(z.number().nullable()),
  }),
});

export type RainByDay = ReadonlyMap<IsoDate, RainHour[]>;

/** Liest die stündliche Vorhersage von Open-Meteo; Stunden ohne Wahrscheinlichkeit entfallen. */
export function parseOpenMeteo(body: string): RainByDay {
  const { hourly } = responseSchema.parse(JSON.parse(body));
  const days = new Map<IsoDate, RainHour[]>();
  hourly.time.forEach((time, index) => {
    const probability = hourly.precipitation_probability[index];
    if (probability === null || probability === undefined) return;
    const date = time.slice(0, 10);
    const start = Number(time.slice(11, 13)) * 60 + Number(time.slice(14, 16));
    const mm = hourly.precipitation[index] ?? 0;
    days.set(date, [...(days.get(date) ?? []), { start, probability, mm }]);
  });
  return days;
}

export function openMeteoUrl(point: GeoPoint, timeZone: string): string {
  const params = new URLSearchParams({
    latitude: String(point.lat),
    longitude: String(point.lon),
    hourly: "precipitation_probability,precipitation",
    timezone: timeZone,
    forecast_days: String(FORECAST_DAYS),
  });
  return `https://api.open-meteo.com/v1/forecast?${params}`;
}

export interface RainForecastDeps {
  http: HttpClient;
  cache: Cache;
  logger: Logger;
  /** Bezugspunkt (Stadtmitte); ohne Punkt gibt es keine Vorhersage. */
  point: GeoPoint | undefined;
  timeZone: string;
}

/**
 * Regenvorhersage für die Stadt. Übermittelt werden nur die Koordinaten der Stadtmitte;
 * eine Abfrage deckt alle Tage ab (Cache 1 h). Fehler werden geloggt und ergeben
 * „keine Vorhersage“ – die Seite funktioniert dann unverändert.
 */
export class RainForecast {
  constructor(private readonly deps: RainForecastDeps) {}

  async forDay(date: IsoDate): Promise<RainHour[] | undefined> {
    const { point, timeZone, cache, http, logger } = this.deps;
    if (!point) return undefined;
    try {
      const url = openMeteoUrl(point, timeZone);
      const { value } = await cache.getOrLoad(`weather:${url}`, FORECAST_TTL_MS, async () =>
        parseOpenMeteo((await http.get(url)).body),
      );
      return value.get(date);
    } catch (error) {
      logger.warn("Regenvorhersage nicht verfügbar", {
        error: error instanceof Error ? error.name : "unknown",
      });
      return undefined;
    }
  }
}
