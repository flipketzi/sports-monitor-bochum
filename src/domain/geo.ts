import type { GeoPoint, Place } from "@/config/schema";

/** Startpunkt für Entfernungen: ein Stadtteil oder der eigene (gerundete) Standort. */
export interface StartPoint extends GeoPoint {
  label: string;
}

export const START_COOKIE = "startpunkt";
export const OWN_POSITION_LABEL = "Mein Standort";

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Luftlinie nach Haversine. */
export function distanceKm(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** "ca. 850 m" bzw. "ca. 4,2 km" (Luftlinie, daher bewusst ungefähr). */
export function formatDistance(km: number): string {
  if (km < 1) return `ca. ${Math.max(100, Math.round(km * 10) * 100)} m`;
  return `ca. ${km.toLocaleString("de-DE", { maximumFractionDigits: 1, minimumFractionDigits: 1 })} km`;
}

/** Rundet auf drei Nachkommastellen (~100 m) – genauer muss der Standort nicht gespeichert werden. */
export function roundCoordinate(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function isGeoPoint(lat: number, lon: number): boolean {
  return (
    Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180
  );
}

/** Cookie-Wert: `place:<id>` oder `pos:<lat>,<lon>`. */
export function serializeStartPoint(start: { placeId: string } | GeoPoint): string {
  if ("placeId" in start) return `place:${start.placeId}`;
  return `pos:${roundCoordinate(start.lat)},${roundCoordinate(start.lon)}`;
}

/** Liest den Cookie-Wert tolerant; Unbekanntes ergibt keinen Startpunkt. */
export function parseStartPoint(
  raw: string | undefined,
  places: readonly Place[],
): StartPoint | undefined {
  if (!raw) return undefined;
  if (raw.startsWith("place:")) {
    const place = places.find((candidate) => candidate.id === raw.slice("place:".length));
    return place && { lat: place.lat, lon: place.lon, label: place.name };
  }
  const match = /^pos:(-?\d{1,2}(?:\.\d{1,3})?),(-?\d{1,3}(?:\.\d{1,3})?)$/.exec(raw);
  if (!match) return undefined;
  const lat = Number(match[1]);
  const lon = Number(match[2]);
  return isGeoPoint(lat, lon) ? { lat, lon, label: OWN_POSITION_LABEL } : undefined;
}

/** Prüft rohe Formularwerte für den eigenen Standort. */
export function parsePosition(lat: unknown, lon: unknown): GeoPoint | undefined {
  if (typeof lat !== "string" || typeof lon !== "string" || !lat || !lon) return undefined;
  const point = { lat: Number(lat), lon: Number(lon) };
  return isGeoPoint(point.lat, point.lon) ? point : undefined;
}

/** Sortiert nach Entfernung; Einträge ohne Koordinaten bleiben in alter Reihenfolge am Ende. */
export function sortByDistance<T>(
  items: readonly T[],
  start: GeoPoint,
  geoOf: (item: T) => GeoPoint | undefined,
): T[] {
  const withGeo = items
    .map((item) => ({ item, geo: geoOf(item) }))
    .filter((entry): entry is { item: T; geo: GeoPoint } => entry.geo !== undefined)
    .map((entry) => ({ item: entry.item, km: distanceKm(start, entry.geo) }))
    .sort((a, b) => a.km - b.km)
    .map((entry) => entry.item);
  return [...withGeo, ...items.filter((item) => geoOf(item) === undefined)];
}

/** Routenlink: nur das Ziel wird übergeben, den Start ermittelt der Kartendienst selbst. */
export function routeUrl(destination: GeoPoint): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${destination.lat},${destination.lon}`;
}
