import type { IsoDate } from "@/domain/time";
import type { Season } from "./schema";

/** Liegt `date` in der (ggf. jahresübergreifenden) Saison? Ohne Saison: immer. */
export function isInSeason(season: Season | undefined, date: IsoDate): boolean {
  if (!season) return true;
  const monthDay = date.slice(5);
  if (season.from <= season.to) {
    return monthDay >= season.from && monthDay <= season.to;
  }
  return monthDay >= season.from || monthDay <= season.to;
}
