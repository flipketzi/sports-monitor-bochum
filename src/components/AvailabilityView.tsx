import Link from "next/link";
import type { DayAvailability } from "@/domain/availability";
import { freeMinutes } from "@/domain/filters";
import { clampDate, queryHref, type AvailabilityQuery } from "@/domain/query";
import { addDays, type IsoDate } from "@/domain/time";
import { ClubCard } from "./ClubCard";
import { FilterBar } from "./FilterBar";
import { relativeDayLabel } from "./format";

interface AvailabilityViewProps {
  day: DayAvailability;
  query: AvailabilityQuery;
  today: IsoDate;
  timeZone: string;
}

function summarize(day: DayAvailability) {
  const withFree = day.clubs.filter((club) => club.facilities.some((f) => freeMinutes(f) > 0));
  const windows = day.clubs
    .flatMap((club) => club.facilities)
    .flatMap((facility) => facility.courts)
    .reduce((sum, court) => sum + court.free.length, 0);
  return { clubs: withFree.length, windows };
}

export function AvailabilityView({ day, query, today, timeZone }: AvailabilityViewProps) {
  const { clubs, windows } = summarize(day);
  const previous = clampDate(addDays(query.date, -1), today);
  const next = clampDate(addDays(query.date, 1), today);

  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-ink">Freie Tennisplätze in Bochum</h1>
        <nav aria-label="Tag wechseln" className="flex items-center gap-3 text-sm">
          <Link
            href={queryHref({ ...query, date: previous }, today)}
            aria-disabled={previous === query.date}
            className="rounded-md px-2 py-1 text-accent aria-disabled:pointer-events-none aria-disabled:opacity-40"
          >
            ← Vortag
          </Link>
          <span className="font-semibold text-ink">{relativeDayLabel(query.date, today)}</span>
          <Link
            href={queryHref({ ...query, date: next }, today)}
            aria-disabled={next === query.date}
            className="rounded-md px-2 py-1 text-accent aria-disabled:pointer-events-none aria-disabled:opacity-40"
          >
            Folgetag →
          </Link>
        </nav>
      </header>

      <FilterBar query={query} today={today} />

      <p className="text-sm text-ink-muted" aria-live="polite">
        {windows > 0
          ? `${windows} freie Zeitfenster bei ${clubs} ${clubs === 1 ? "Verein" : "Vereinen"}`
          : "Keine freien Zeitfenster für diese Auswahl."}
      </p>

      {day.clubs.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line p-6 text-center text-ink-muted">
          Keine Anlage passt zu den Filtern. Versuche „Alle“ bei Platzart oder „Buchbar für: Alle“.
        </p>
      ) : (
        <div className="space-y-4">
          {day.clubs.map((club) => (
            <ClubCard key={club.club.id} availability={club} timeZone={timeZone} />
          ))}
        </div>
      )}

      <footer className="pt-4 text-xs text-ink-muted">
        Angaben ohne Gewähr – verbindlich ist das Buchungssystem des Vereins. Gastregeln und Preise
        aus öffentlichen Vereinsangaben (Stand Dezember 2026).
      </footer>
    </main>
  );
}
