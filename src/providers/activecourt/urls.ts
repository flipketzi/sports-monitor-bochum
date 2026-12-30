import type { IsoDate } from "@/domain/time";
import type { ActiveCourtSource } from "./source";

/** Tagesansicht aller Plätze eines Typs. Dient zugleich als Deep-Link zur Buchung. */
export function dayUrl(source: ActiveCourtSource, date: IsoDate): string {
  const params = new URLSearchParams({ type_id: String(source.typeId), page: "1", date });
  return `${source.origin}/reservations.php?${params.toString()}`;
}
