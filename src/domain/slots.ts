import type { CourtAvailability, DaySchedule, TimeRange } from "./model";
import { clipRanges, subtractRanges } from "./ranges";
import type { Minutes } from "./time";

export interface FreeTimeOptions {
  /**
   * Frühester sinnvoller Beginn (z. B. „jetzt“ am heutigen Tag). Wird auf das Raster
   * des Buchungssystems aufgerundet, damit nur tatsächlich buchbare Startzeiten erscheinen.
   */
  notBefore?: Minutes;
}

/** Rundet `minute` auf das nächste Rasterende ab `origin` auf. */
export function ceilToGrid(minute: Minutes, origin: Minutes, step: number): Minutes {
  if (step <= 0) throw new RangeError("Rasterweite muss positiv sein");
  if (minute <= origin) return origin;
  return origin + Math.ceil((minute - origin) / step) * step;
}

/** Berechnet die freien Zeitfenster je Platz aus einem Tagesplan. */
export function computeFreeTimes(
  schedule: DaySchedule,
  options: FreeTimeOptions = {},
): CourtAvailability[] {
  const { opening, slotMinutes } = schedule;
  const earliest =
    options.notBefore === undefined
      ? opening.start
      : ceilToGrid(options.notBefore, opening.start, slotMinutes);
  const window: TimeRange = { start: earliest, end: opening.end };

  return schedule.courts.map((court) => {
    const occupied = schedule.occupancies.filter((o) => o.courtId === court.id);
    const free = clipRanges(subtractRanges(opening, occupied), window).filter(
      (range) => range.end - range.start >= slotMinutes,
    );
    const prices = (schedule.prices ?? [])
      .filter((price) => price.courtId === court.id)
      .map(({ start, end, cents }) => ({ start, end, cents }));
    return prices.length > 0 ? { court, free, prices } : { court, free };
  });
}
