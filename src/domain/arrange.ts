import type { GeoPoint } from "@/config/schema";
import type { DayAvailability } from "./availability";
import { pickFavorites, type Favorites } from "./favorites";
import { sortByDistance, type StartPoint } from "./geo";
import { cheapestCents } from "./prices";
import type { AvailabilityQuery } from "./query";

/** Persönliche Einstellungen des Browsers, die Reihenfolge und Auswahl beeinflussen. */
export interface Preferences {
  favorites: Favorites;
  start?: StartPoint | undefined;
}

interface Accessors<T> {
  id: (item: T) => string;
  geo: (item: T) => GeoPoint | undefined;
}

/**
 * Reihenfolge der Vereine: optional nach Entfernung (nur mit Startpunkt), danach
 * Favoriten zuerst; „nur Favoriten“ filtert. Die Eingangsreihenfolge gilt sonst weiter.
 */
export function arrange<T>(
  items: readonly T[],
  query: Pick<AvailabilityQuery, "sort" | "favorites">,
  preferences: Preferences,
  accessors: Accessors<T>,
): T[] {
  const sorted =
    query.sort === "distance" && preferences.start
      ? sortByDistance(items, preferences.start, accessors.geo)
      : items;
  return pickFavorites(sorted, query.favorites, preferences.favorites, accessors.id);
}

/** Günstigster freier Platz zuerst; Vereine ohne bekannte Preise behalten ihre Reihenfolge am Ende. */
function sortByPrice(clubs: DayAvailability["clubs"]): DayAvailability["clubs"] {
  const priced = clubs
    .map((club) => ({ club, cents: cheapestCents(club) }))
    .filter(
      (entry): entry is { club: (typeof clubs)[number]; cents: number } =>
        entry.cents !== undefined,
    )
    .sort((a, b) => a.cents - b.cents)
    .map((entry) => entry.club);
  return [...priced, ...clubs.filter((club) => cheapestCents(club) === undefined)];
}

/** `arrange` für einen (bereits gefilterten) Tag; Preise gibt es nur pro Tag. */
export function arrangeDay(
  day: DayAvailability,
  query: Pick<AvailabilityQuery, "sort" | "favorites">,
  preferences: Preferences,
): DayAvailability {
  const clubs = query.sort === "price" ? sortByPrice(day.clubs) : day.clubs;
  return {
    ...day,
    clubs: arrange(clubs, query, preferences, {
      id: (club) => club.club.id,
      geo: (club) => club.club.geo,
    }),
  };
}
