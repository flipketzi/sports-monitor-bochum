import type { FavoriteFilter } from "./query";

/**
 * Favoriten sind eine Menge von Vereins-IDs. Sie liegen nur im Browser (Cookie) und
 * werden ausschließlich an den eigenen, lokalen Server geschickt.
 */
export type Favorites = ReadonlySet<string>;

export const FAVORITES_COOKIE = "favoriten";
/** Obergrenze, damit ein manipuliertes Cookie nichts aufbläht. */
export const MAX_FAVORITES = 50;

const CLUB_ID = /^[a-z0-9-]{1,64}$/;

/** Liest das Cookie tolerant: Unbekanntes und Ungültiges wird verworfen. */
export function parseFavorites(raw: string | undefined): Favorites {
  if (!raw) return new Set();
  const ids = raw
    .split(",")
    .map((id) => id.trim())
    .filter((id) => CLUB_ID.test(id));
  return new Set(ids.slice(0, MAX_FAVORITES));
}

export function serializeFavorites(favorites: Favorites): string {
  return [...favorites].sort().join(",");
}

export function toggleFavorite(favorites: Favorites, clubId: string): Favorites {
  const next = new Set(favorites);
  if (next.has(clubId)) next.delete(clubId);
  else if (next.size < MAX_FAVORITES) next.add(clubId);
  return next;
}

/** Stellt Favoriten nach vorn; die Reihenfolge innerhalb beider Gruppen bleibt erhalten. */
export function favoritesFirst<T>(
  items: readonly T[],
  favorites: Favorites,
  idOf: (item: T) => string,
) {
  return [
    ...items.filter((item) => favorites.has(idOf(item))),
    ...items.filter((item) => !favorites.has(idOf(item))),
  ];
}

/** Optional nur Favoriten, in jedem Fall Favoriten zuerst. */
export function pickFavorites<T>(
  items: readonly T[],
  filter: FavoriteFilter,
  favorites: Favorites,
  idOf: (item: T) => string,
): T[] {
  const kept = filter === "only" ? items.filter((item) => favorites.has(idOf(item))) : items;
  return favoritesFirst(kept, favorites, idOf);
}
