import Link from "next/link";
import type { DayAvailability } from "@/domain/availability";
import { freeMinutes } from "@/domain/filters";
import { clampDate, queryHref, type AvailabilityQuery } from "@/domain/query";
import { addDays, formatGermanDate, type IsoDate } from "@/domain/time";
import { BallArt, ChevronIcon, CourtArt } from "./art";
import { ClubCard } from "./ClubCard";
import type { RainHour } from "@/domain/weather";
import type { FavoriteControl } from "./Favorites";
import { ViewOptions, type LocationControl } from "./ViewOptions";
import { FilterBar } from "./FilterBar";
import { relativeDayLabel } from "./format";
import { SiteNav } from "./SiteHeader";

interface AvailabilityViewProps {
  day: DayAvailability;
  query: AvailabilityQuery;
  today: IsoDate;
  timeZone: string;
  favorites?: FavoriteControl;
  location?: LocationControl;
  rain?: RainHour[] | undefined;
}

function summarize(day: DayAvailability) {
  const withFree = day.clubs.filter((club) => club.facilities.some((f) => freeMinutes(f) > 0));
  const windows = day.clubs
    .flatMap((club) => club.facilities)
    .flatMap((facility) => facility.courts)
    .reduce((sum, court) => sum + court.free.length, 0);
  return { clubs: withFree.length, windows };
}

const dayLinkClass =
  "grid size-10 place-items-center rounded-full bg-court-line/10 text-court-line hover:bg-court-line/20 focus-visible:outline-2 focus-visible:outline-ball aria-disabled:pointer-events-none aria-disabled:opacity-30";

export function AvailabilityView({
  day,
  query,
  today,
  timeZone,
  favorites,
  location,
  rain,
}: AvailabilityViewProps) {
  const { clubs, windows } = summarize(day);
  const previous = clampDate(addDays(query.date, -1), today);
  const next = clampDate(addDays(query.date, 1), today);
  const dayLabel = relativeDayLabel(query.date, today);
  const axis = { start: query.fromHour * 60, end: query.toHour * 60 };

  return (
    <>
      <header className="relative isolate overflow-hidden bg-court text-court-line">
        <CourtArt className="absolute top-1/2 -right-24 -z-10 hidden w-[46rem] -translate-y-1/2 rotate-[-8deg] text-court-line/15 md:block" />
        <div className="mx-auto max-w-[100rem] px-4 pt-5 pb-6 sm:px-8">
          <div className="mb-4 flex justify-end lg:mb-2">
            <SiteNav current="/" />
          </div>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="flex items-center gap-4">
              <BallArt className="ball-drop size-12 shrink-0 sm:size-16" />
              <div>
                <h1 className="text-4xl leading-none font-extrabold font-stretch-condensed sm:text-6xl">
                  Freie Tennisplätze in Bochum
                </h1>
                <p className="mt-2 max-w-xl text-sm text-court-line/75 sm:text-base">
                  Halle und Freiplätze der Bochumer Vereine, direkt aus den Buchungssystemen.
                </p>
              </div>
            </div>
            <nav aria-label="Tag wechseln" className="flex items-center gap-3">
              <Link
                href={queryHref({ ...query, date: previous }, today)}
                aria-disabled={previous === query.date}
                className={dayLinkClass}
              >
                <ChevronIcon className="size-5 rotate-180" />
                <span className="sr-only">Vortag</span>
              </Link>
              <p className="min-w-36 text-center">
                <span className="block text-2xl leading-tight font-bold font-stretch-condensed text-ball">
                  {dayLabel}
                </span>
                {dayLabel !== formatGermanDate(query.date) && (
                  <span className="block text-xs text-court-line/70">
                    {formatGermanDate(query.date)}
                  </span>
                )}
              </p>
              <Link
                href={queryHref({ ...query, date: next }, today)}
                aria-disabled={next === query.date}
                className={dayLinkClass}
              >
                <ChevronIcon className="size-5" />
                <span className="sr-only">Folgetag</span>
              </Link>
            </nav>
          </div>
          <div className="mt-6">
            <FilterBar query={query} today={today} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[100rem] space-y-4 px-4 py-6 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-lg font-semibold font-stretch-condensed text-ink" aria-live="polite">
            {windows > 0
              ? `${windows} freie Zeitfenster bei ${clubs} ${clubs === 1 ? "Verein" : "Vereinen"}`
              : "Keine freien Zeitfenster für diese Auswahl."}
          </p>
          <p className="flex items-center gap-4 text-xs text-ink-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-6 rounded-sm bg-ball" aria-hidden="true" />
              frei – Klick öffnet die Buchung
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-6 rounded-sm bg-track" aria-hidden="true" />
              belegt oder geschlossen
            </span>
          </p>
        </div>

        {(favorites || location) && (
          <ViewOptions
            query={query}
            today={today}
            path="/"
            favorites={favorites?.favorites}
            location={location}
            priceSort
          />
        )}

        {day.clubs.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line p-8 text-center text-ink-muted">
            {query.favorites === "only" && favorites?.favorites.size === 0
              ? "Noch keine Favoriten. Markiere Vereine mit dem Stern neben dem Namen."
              : "Keine Anlage passt zu den Filtern. Versuche „Alle“ bei Platzart oder „Buchbar für: Alle“."}
          </p>
        ) : (
          <div className="space-y-3">
            {day.clubs.map((club) => (
              <ClubCard
                key={club.club.id}
                availability={club}
                timeZone={timeZone}
                axis={axis}
                {...(favorites ? { favorites } : {})}
                start={location?.start}
                rain={rain}
              />
            ))}
          </div>
        )}

        <footer className="pt-4 text-xs text-ink-muted">
          Angaben ohne Gewähr – verbindlich ist das Buchungssystem des Vereins. Gastregeln und
          Preise aus öffentlichen Vereinsangaben (Stand Dezember 2026). Logos: jeweilige Vereine.
        </footer>
      </main>
    </>
  );
}
