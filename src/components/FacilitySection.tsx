import { useId } from "react";
import type { FacilityAvailability } from "@/domain/availability";
import { formatClock, formatRange, GUEST_LABELS, KIND_LABELS, statusMessage } from "./format";

const guestTone = {
  yes: "bg-positive-soft text-positive",
  unknown: "bg-neutral-soft text-ink-muted",
  "with-member": "bg-warning-soft text-warning",
  no: "bg-warning-soft text-warning",
} as const;

interface FacilitySectionProps {
  availability: FacilityAvailability;
  timeZone: string;
}

export function FacilitySection({ availability, timeZone }: FacilitySectionProps) {
  const { facility, courts, status, bookingUrl, fetchedAt } = availability;
  const message = statusMessage(status, courts.length > 0);
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="border-t border-line pt-3 first:border-t-0 first:pt-0"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h3 id={headingId} className="font-semibold text-ink">
          {facility.label}
        </h3>
        <span className="rounded-full bg-neutral-soft px-2 py-0.5 text-xs text-ink-muted">
          {KIND_LABELS[facility.kind]}
          {facility.surface ? ` · ${facility.surface}` : ""}
        </span>
        <span className={`rounded-full px-2 py-0.5 text-xs ${guestTone[facility.guests.access]}`}>
          {GUEST_LABELS[facility.guests.access]}
        </span>
      </div>

      {facility.guests.note && (
        <p className="mt-1 text-sm text-ink-muted">{facility.guests.note}</p>
      )}

      {courts.length > 0 && (
        <ul className="mt-2 space-y-1.5" aria-label={`Freie Zeiten ${facility.label}`}>
          {courts.map(({ court, free }) => (
            <li key={court.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="w-28 shrink-0 text-sm text-ink">
                {court.name}
                {court.description && (
                  <span className="block text-xs text-ink-muted">{court.description}</span>
                )}
              </span>
              <span className="flex flex-wrap gap-1.5">
                {free.map((range) => (
                  <span
                    key={range.start}
                    className="rounded-md bg-positive-soft px-2 py-0.5 font-mono text-sm tabular-nums text-positive"
                  >
                    {formatRange(range)}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      )}

      {message && (
        <p role="status" className="mt-2 text-sm text-ink-muted">
          {message}
        </p>
      )}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        {bookingUrl ? (
          <a
            href={bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-accent underline-offset-2 hover:underline"
          >
            Beim Verein buchen ↗
          </a>
        ) : (
          <span>Kein Online-Link bekannt</span>
        )}
        {fetchedAt && <span>Stand {formatClock(fetchedAt, timeZone)} Uhr</span>}
      </div>
    </section>
  );
}
