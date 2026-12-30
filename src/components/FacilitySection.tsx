import { useId, type CSSProperties } from "react";
import type { FacilityAvailability } from "@/domain/availability";
import type { TimeRange } from "@/domain/model";
import { formatPriceSpan, priceSpan } from "@/domain/prices";
import { rainyRanges, type RainHour } from "@/domain/weather";
import { ExternalIcon, IndoorIcon, OutdoorIcon } from "./art";
import { formatClock, formatRange, GUEST_LABELS, KIND_LABELS, statusMessage } from "./format";
import { axisHours, axisLabels, barPosition } from "./timeline";

const guestTone = {
  yes: "bg-positive-soft text-positive",
  unknown: "bg-neutral-soft text-ink-muted",
  "with-member": "bg-warning-soft text-warning",
  no: "bg-warning-soft text-warning",
} as const;

export const DEFAULT_AXIS: TimeRange = { start: 6 * 60, end: 24 * 60 };

interface FacilitySectionProps {
  availability: FacilityAvailability;
  timeZone: string;
  /** Sichtbarer Zeitraum der Zeitleisten (entspricht dem Filter „Von/Bis“). */
  axis?: TimeRange;
  /** Stündliche Regenvorhersage (nur für Freiplätze übergeben). */
  rain?: RainHour[] | undefined;
}

/**
 * Eine Platzgruppe (z. B. Halle): pro Platz eine Zeitleiste, freie Zeiten als gelbe Balken.
 * Auf schmalen Bildschirmen werden die Balken zu umbrechenden Zeit-Chips.
 */
export function FacilitySection({
  availability,
  timeZone,
  axis = DEFAULT_AXIS,
  rain,
}: FacilitySectionProps) {
  const { facility, courts, status, bookingUrl, bookingUrlHasDate, fetchedAt } = availability;
  const message = statusMessage(status, courts.length > 0);
  const headingId = useId();
  const KindIcon = facility.kind === "indoor" ? IndoorIcon : OutdoorIcon;
  const trackStyle = { backgroundSize: `${100 / axisHours(axis)}% 100%` } satisfies CSSProperties;
  const hasPrices = courts.some((entry) => priceSpan(entry.prices, entry.free) !== undefined);

  return (
    <section aria-labelledby={headingId} className="py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <KindIcon className="size-5 text-court-soft" />
        <span className="sr-only">{KIND_LABELS[facility.kind]}:</span>
        <h3 id={headingId} className="text-lg font-bold font-stretch-condensed text-ink">
          {facility.label}
        </h3>
        {facility.surface && (
          <span className="rounded-full bg-neutral-soft px-2 py-0.5 text-xs text-ink-muted">
            {facility.surface}
          </span>
        )}
        <span className={`rounded-full px-2 py-0.5 text-xs ${guestTone[facility.guests.access]}`}>
          {GUEST_LABELS[facility.guests.access]}
        </span>
      </div>
      {facility.guests.note && (
        <p className="mt-1 max-w-prose text-sm text-ink-muted">{facility.guests.note}</p>
      )}

      {courts.length > 0 && (
        <div className="mt-3">
          <div
            aria-hidden="true"
            className="relative ml-32 hidden h-4 text-[11px] text-ink-muted tabular-nums sm:block"
          >
            {axisLabels(axis).map(({ hour, left }) => (
              <span
                key={hour}
                className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full"
                style={{ left: `${left}%` }}
              >
                {hour}
              </span>
            ))}
          </div>
          {rain && <RainRow hours={rain} axis={axis} />}
          <ul className="space-y-1.5" aria-label={`Freie Zeiten ${facility.label}`}>
            {courts.map(({ court, free, prices }) => {
              const courtPrice = priceSpan(prices, free);
              return (
                <li
                  key={court.id}
                  className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-0"
                >
                  <span className="text-sm leading-tight text-ink sm:w-32 sm:shrink-0 sm:pr-3">
                    {court.name}
                    {court.description && (
                      <span className="block text-xs text-ink-muted">{court.description}</span>
                    )}
                    {courtPrice && (
                      <span className="block text-xs text-ink-muted tabular-nums">
                        {formatPriceSpan(courtPrice)}
                      </span>
                    )}
                  </span>
                  <span
                    className="flex min-h-8 flex-1 flex-wrap gap-1.5 rounded-md sm:relative sm:block sm:h-8 sm:bg-track sm:bg-[linear-gradient(to_right,var(--color-track-tick)_1px,transparent_1px)]"
                    style={trackStyle}
                  >
                    {free.map((range) => {
                      const { left, width } = barPosition(range, axis);
                      const label = formatRange(range);
                      const windowPrice = priceSpan(prices, [range]);
                      const priceNote = windowPrice ? `, ${formatPriceSpan(windowPrice)}` : "";
                      const position = {
                        "--left": `${left}%`,
                        "--width": `${width}%`,
                      } as CSSProperties;
                      const barClass =
                        "inline-flex h-8 items-center justify-center overflow-hidden whitespace-nowrap rounded-md bg-ball px-2 text-sm font-semibold font-stretch-condensed tabular-nums text-on-ball sm:absolute sm:inset-y-0 sm:left-(--left) sm:w-(--width) sm:px-1 sm:text-xs 2xl:text-sm";
                      return bookingUrl ? (
                        <a
                          key={range.start}
                          href={bookingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`${court.name}: frei ${label}${priceNote} – beim Verein buchen`}
                          className={`${barClass} hover:bg-ball-strong focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-court`}
                          style={position}
                        >
                          {label}
                        </a>
                      ) : (
                        <span
                          key={range.start}
                          title={`frei ${label}${priceNote}`}
                          className={barClass}
                          style={position}
                        >
                          {label}
                        </span>
                      );
                    })}
                  </span>
                </li>
              );
            })}
          </ul>
          {hasPrices && (
            <p className="mt-2 text-xs text-ink-muted">
              €/h laut Buchungssystem ohne Anmeldung, ohne Gewähr; Gastpreise können abweichen.
            </p>
          )}
        </div>
      )}

      {message && (
        <p
          role="status"
          className="mt-2 rounded-md bg-neutral-soft px-3 py-2 text-sm text-ink-muted"
        >
          {message}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        {bookingUrl ? (
          <span className="flex flex-wrap items-center gap-x-2">
            <a
              href={bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-accent underline-offset-2 hover:underline"
            >
              Beim Verein buchen
              <ExternalIcon className="size-3.5" />
            </a>
            {!bookingUrlHasDate && <span>(Tag dort selbst wählen)</span>}
          </span>
        ) : (
          <span>Kein Online-Link bekannt</span>
        )}
        {fetchedAt && <span>Stand {formatClock(fetchedAt, timeZone)} Uhr</span>}
      </div>
    </section>
  );
}

/** Dezente Regenzeile über den Zeitleisten der Freiplätze (Open-Meteo, Wahrscheinlichkeit ≥ 50 %). */
function RainRow({ hours, axis }: { hours: RainHour[]; axis: TimeRange }) {
  const ranges = rainyRanges(hours, axis);
  if (ranges.length === 0) {
    return <p className="mb-1.5 text-xs text-ink-muted sm:ml-32">Kein Regen erwartet</p>;
  }
  const summary = ranges
    .map((range) => `${formatRange(range)} Uhr (bis ${range.probability} %)`)
    .join(", ");
  return (
    <div className="mb-1.5 flex flex-col gap-1 sm:flex-row sm:items-center">
      <span className="text-xs font-semibold text-rain sm:w-32 sm:shrink-0 sm:pr-3">
        Regenrisiko
      </span>
      <span className="text-xs text-rain sm:sr-only">{summary}</span>
      <span aria-hidden="true" className="relative hidden h-2 flex-1 sm:block">
        {ranges.map((range) => {
          const { left, width } = barPosition(range, axis);
          return (
            <span
              key={range.start}
              title={`Regen wahrscheinlich ${formatRange(range)} (bis ${range.probability} %)`}
              className="absolute inset-y-0 rounded-full bg-rain/70"
              style={{ left: `${left}%`, width: `${width}%` }}
            />
          );
        })}
      </span>
    </div>
  );
}
