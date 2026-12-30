import type { ClubAvailability } from "./availability";
import type { PricedRange, TimeRange } from "./model";

export interface PriceSpan {
  /** Niedrigster und höchster Stundenpreis in Cent. */
  min: number;
  max: number;
}

/** Preis auf eine Stunde umgerechnet (Zeitfenster können 30, 60 oder 90 min lang sein). */
export function centsPerHour(price: PricedRange): number {
  return Math.round((price.cents * 60) / (price.end - price.start));
}

/** Preisspanne der Preise, die sich mit einem der Zeitfenster überschneiden. */
export function priceSpan(
  prices: readonly PricedRange[] | undefined,
  windows: readonly TimeRange[],
): PriceSpan | undefined {
  const hourly = (prices ?? [])
    .filter((price) => windows.some((w) => price.start < w.end && price.end > w.start))
    .map(centsPerHour);
  if (hourly.length === 0) return undefined;
  return { min: Math.min(...hourly), max: Math.max(...hourly) };
}

/** Günstigster Stundenpreis eines freien Fensters im (gefilterten) Verein. */
export function cheapestCents(club: ClubAvailability): number | undefined {
  const spans = club.facilities
    .flatMap((facility) => facility.courts)
    .map((court) => priceSpan(court.prices, court.free))
    .filter((span) => span !== undefined);
  return spans.length > 0 ? Math.min(...spans.map((span) => span.min)) : undefined;
}

/** "21 €" bzw. "21,50 €". */
export function formatEuro(cents: number): string {
  const euros = cents / 100;
  return `${euros.toLocaleString("de-DE", {
    minimumFractionDigits: Number.isInteger(euros) ? 0 : 2,
    maximumFractionDigits: 2,
  })} €`;
}

/** "21 €/h" bzw. "19–23 €/h". */
export function formatPriceSpan(span: PriceSpan): string {
  if (span.min === span.max) return `${formatEuro(span.min)}/h`;
  return `${formatEuro(span.min).replace(" €", "")}–${formatEuro(span.max)}/h`;
}
