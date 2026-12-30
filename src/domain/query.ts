import { z } from "zod";
import { addDays, diffDays, isIsoDate, type IsoDate } from "./time";

export const KIND_FILTERS = ["all", "indoor", "outdoor"] as const;
export const GUEST_FILTERS = ["only", "all"] as const;
export const FAVORITE_FILTERS = ["all", "only"] as const;
export const SORT_ORDERS = ["free", "distance", "price"] as const;
export const MIN_DURATIONS = [30, 60, 90, 120] as const;
export const MAX_DAYS_AHEAD = 14;

export type KindFilter = (typeof KIND_FILTERS)[number];
export type GuestFilter = (typeof GUEST_FILTERS)[number];
export type FavoriteFilter = (typeof FAVORITE_FILTERS)[number];
export type SortOrder = (typeof SORT_ORDERS)[number];

/** Filter der Übersicht. Alle Werte sind in der URL abgebildet (teilbare Links). */
export interface AvailabilityQuery {
  date: IsoDate;
  /** Zeitfenster in vollen Stunden, `to` exklusiv (z. B. 18–21). */
  fromHour: number;
  toHour: number;
  kind: KindFilter;
  /** "only": nur Plätze, die Nichtmitglieder selbst buchen können (Standard). */
  guests: GuestFilter;
  /** Mindestlänge eines freien Fensters in Minuten. */
  minDuration: number;
  /** "only": nur als Favorit markierte Vereine. */
  favorites: FavoriteFilter;
  /**
   * "free": meiste freie Zeit zuerst; "distance": nächste zuerst (braucht einen Startpunkt);
   * "price": günstigster freier Platz zuerst (nur Tagesansicht, Vereine ohne Preis am Ende).
   */
  sort: SortOrder;
}

export function defaultQuery(today: IsoDate): AvailabilityQuery {
  return {
    date: today,
    fromHour: 6,
    toHour: 24,
    kind: "all",
    guests: "only",
    minDuration: 60,
    favorites: "all",
    sort: "free",
  };
}

type RawParams = URLSearchParams | Record<string, string | string[] | undefined>;

function read(params: RawParams, key: string): string | undefined {
  if (params instanceof URLSearchParams) return params.get(key) ?? undefined;
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

const hour = z.coerce.number().int().min(0).max(24);

/**
 * Liest die Filter aus URL-Parametern. Ungültige oder fehlende Werte fallen still auf
 * Standardwerte zurück – eine manipulierte URL soll nie zu einer Fehlerseite führen.
 */
export function parseQuery(params: RawParams, today: IsoDate): AvailabilityQuery {
  const defaults = defaultQuery(today);
  const pick = <T>(schema: z.ZodType<T>, key: string, fallback: T): T => {
    const result = schema.safeParse(read(params, key));
    return result.success ? result.data : fallback;
  };

  const rawDate = read(params, "date");
  const date = rawDate && isIsoDate(rawDate) ? clampDate(rawDate, today) : defaults.date;

  let fromHour = pick(hour, "from", defaults.fromHour);
  let toHour = pick(hour, "to", defaults.toHour);
  if (fromHour >= toHour) {
    fromHour = defaults.fromHour;
    toHour = defaults.toHour;
  }

  return {
    date,
    fromHour,
    toHour,
    kind: pick(z.enum(KIND_FILTERS), "kind", defaults.kind),
    guests: pick(z.enum(GUEST_FILTERS), "guests", defaults.guests),
    minDuration: pick(
      z.coerce.number().pipe(z.union(MIN_DURATIONS.map((value) => z.literal(value)))),
      "min",
      defaults.minDuration,
    ),
    favorites: pick(z.enum(FAVORITE_FILTERS), "fav", defaults.favorites),
    sort: pick(z.enum(SORT_ORDERS), "sort", defaults.sort),
  };
}

/** Begrenzt ein Datum auf heute … heute + MAX_DAYS_AHEAD. */
export function clampDate(date: IsoDate, today: IsoDate): IsoDate {
  const offset = diffDays(today, date);
  if (offset < 0) return today;
  if (offset > MAX_DAYS_AHEAD) return addDays(today, MAX_DAYS_AHEAD);
  return date;
}

/** Serialisiert eine Query (nur Abweichungen vom Standard) für Links. */
export function toSearchParams(query: AvailabilityQuery, today: IsoDate): URLSearchParams {
  const defaults = defaultQuery(today);
  const params = new URLSearchParams();
  if (query.date !== defaults.date) params.set("date", query.date);
  if (query.fromHour !== defaults.fromHour) params.set("from", String(query.fromHour));
  if (query.toHour !== defaults.toHour) params.set("to", String(query.toHour));
  if (query.kind !== defaults.kind) params.set("kind", query.kind);
  if (query.guests !== defaults.guests) params.set("guests", query.guests);
  if (query.minDuration !== defaults.minDuration) params.set("min", String(query.minDuration));
  if (query.favorites !== defaults.favorites) params.set("fav", query.favorites);
  if (query.sort !== defaults.sort) params.set("sort", query.sort);
  return params;
}

export function queryHref(query: AvailabilityQuery, today: IsoDate, path = "/"): string {
  const search = toSearchParams(query, today).toString();
  return search ? `${path}?${search}` : path;
}
