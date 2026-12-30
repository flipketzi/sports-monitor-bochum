import {
  GUEST_FILTERS,
  KIND_FILTERS,
  MAX_DAYS_AHEAD,
  MIN_DURATIONS,
  type AvailabilityQuery,
} from "@/domain/query";
import type { IsoDate } from "@/domain/time";
import { dateOptions, formatDuration, KIND_LABELS } from "./format";

const HOURS = Array.from({ length: 19 }, (_, index) => index + 6); // 6 … 24

const selectClass =
  "w-full min-w-0 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium text-ink focus:outline-2 focus:outline-accent";

interface FilterBarProps {
  query: AvailabilityQuery;
  today: IsoDate;
  /** Ziel des Formulars (Standard: Tagesansicht). */
  action?: string;
  /** Tagesauswahl anzeigen? In der Wochenübersicht nicht nötig. */
  showDate?: boolean;
}

/**
 * Filterformular als normales GET-Formular: funktioniert ohne JavaScript und bildet
 * alle Filter in der URL ab.
 */
export function FilterBar({ query, today, action = "/", showDate = true }: FilterBarProps) {
  return (
    <form
      method="get"
      action={action}
      aria-label="Filter"
      className={`grid grid-cols-2 items-end gap-3 rounded-xl border border-line bg-surface-raised p-4 text-ink shadow-[0_12px_32px_-12px_rgb(0_0_0/0.45)] sm:grid-cols-12 ${showDate ? "xl:grid-cols-[repeat(5,minmax(0,1fr))_auto_auto]" : "xl:grid-cols-[repeat(4,minmax(0,1fr))_auto_auto]"}`}
    >
      {showDate && (
        <label className="col-span-2 flex min-w-0 flex-col gap-1 text-xs font-medium text-ink-muted sm:col-span-3 xl:col-span-1">
          Tag
          <select name="date" defaultValue={query.date} className={selectClass}>
            {dateOptions(today, MAX_DAYS_AHEAD).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      )}

      <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-ink-muted sm:col-span-2 xl:col-span-1">
        Von
        <select name="from" defaultValue={query.fromHour} className={selectClass}>
          {HOURS.slice(0, -1).map((hour) => (
            <option key={hour} value={hour}>{`${hour}:00`}</option>
          ))}
        </select>
      </label>

      <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-ink-muted sm:col-span-2 xl:col-span-1">
        Bis
        <select name="to" defaultValue={query.toHour} className={selectClass}>
          {HOURS.slice(1).map((hour) => (
            <option key={hour} value={hour}>{`${hour}:00`}</option>
          ))}
        </select>
      </label>

      <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-ink-muted sm:col-span-2 xl:col-span-1">
        Mindestens
        <select name="min" defaultValue={query.minDuration} className={selectClass}>
          {MIN_DURATIONS.map((minutes) => (
            <option key={minutes} value={minutes}>
              {formatDuration(minutes)}
            </option>
          ))}
        </select>
      </label>

      <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-ink-muted sm:col-span-3 xl:col-span-1">
        Buchbar für
        <select name="guests" defaultValue={query.guests} className={selectClass}>
          {GUEST_FILTERS.map((value) => (
            <option key={value} value={value}>
              {value === "only" ? "Nichtmitglieder" : "Alle"}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-8 xl:col-span-1">
        <legend className="sr-only">Platzart</legend>
        {KIND_FILTERS.map((kind) => (
          <label
            key={kind}
            className="cursor-pointer rounded-full border border-line px-4 py-2 text-sm font-medium text-ink has-checked:border-selected has-checked:bg-selected has-checked:text-court-line has-focus-visible:outline-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name="kind"
              value={kind}
              defaultChecked={query.kind === kind}
              className="sr-only"
            />
            {KIND_LABELS[kind]}
          </label>
        ))}
      </fieldset>

      <button
        type="submit"
        className="col-span-2 rounded-lg bg-ball px-6 py-2.5 text-sm font-bold text-on-ball hover:bg-ball-strong focus-visible:outline-2 focus-visible:outline-court sm:col-span-4 xl:col-span-1"
      >
        Anzeigen
      </button>
    </form>
  );
}
