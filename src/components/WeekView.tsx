import Link from "next/link";
import type { ReactNode } from "react";
import type { Club } from "@/config/schema";
import type { DayAvailability } from "@/domain/availability";
import { applyQuery } from "@/domain/filters";
import { queryHref, type AvailabilityQuery } from "@/domain/query";
import { formatTime, isoWeekday, type IsoDate } from "@/domain/time";
import { weekCell, type WeekCell } from "@/domain/week";
import type { Favorites } from "@/domain/favorites";
import { StarIcon } from "./art";
import { ClubLogo } from "./ClubLogo";
import { distanceKm, formatDistance } from "@/domain/geo";
import { ViewOptions, type LocationControl } from "./ViewOptions";
import { FilterBar } from "./FilterBar";
import { formatDuration, shortDayLabel } from "./format";
import { SiteHeader } from "./SiteHeader";

interface WeekViewProps {
  query: AvailabilityQuery;
  today: IsoDate;
  clubs: Club[];
  /** Passende Vereine ohne Online-Daten im Zeitraum (als Hinweis unter der Tabelle). */
  withoutData?: Club[];
  /** Favoriten des Browsers (Spalten sind bereits sortiert/gefiltert). */
  favorites?: Favorites;
  location?: LocationControl;
  /** Tageszeilen (in der Seite gestreamt, siehe `WeekRow`). */
  children: ReactNode;
}

/** Übersicht „Tage × Vereine“ für ein Zeitfenster. */
export function WeekView({
  query,
  today,
  clubs,
  withoutData = [],
  favorites,
  location,
  children,
}: WeekViewProps) {
  const start = location?.start;
  return (
    <>
      <SiteHeader
        current="/woche"
        title="Wann ist diese Woche frei?"
        subtitle={`Zeitfenster ${query.fromHour}–${query.toHour} Uhr, mindestens ${formatDuration(query.minDuration)} am Stück. Ein Feld führt zur Tagesansicht des Vereins.`}
      >
        <FilterBar query={query} today={today} action="/woche" showDate={false} />
      </SiteHeader>

      <main className="mx-auto max-w-[100rem] px-4 py-6 sm:px-8">
        {(favorites || location) && (
          <div className="mb-4">
            <ViewOptions
              query={query}
              today={today}
              path="/woche"
              favorites={favorites}
              location={location}
              freeSortLabel="Alphabetisch"
            />
          </div>
        )}
        {clubs.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line p-8 text-center text-ink-muted">
            {query.favorites === "only" && favorites?.size === 0
              ? "Noch keine Favoriten. Markiere Vereine mit dem Stern in der Tagesansicht oder auf der Vereinsseite."
              : "Keine Anlage passt zu den Filtern. Versuche „Alle“ bei Platzart oder „Buchbar für: Alle“."}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-line bg-surface-raised">
            <table className="w-full border-separate border-spacing-1 text-sm">
              <caption className="sr-only">Freie Plätze je Tag und Verein</caption>
              <thead>
                <tr>
                  <th scope="col" className="sticky left-0 z-10 bg-surface-raised px-2 text-left">
                    <span className="sr-only">Tag</span>
                  </th>
                  {clubs.map((club) => (
                    <th
                      key={club.id}
                      scope="col"
                      className="min-w-24 px-1 py-2 align-bottom text-xs leading-tight font-semibold text-ink"
                    >
                      <Link
                        href={`/verein/${club.id}`}
                        aria-label={favorites?.has(club.id) ? `${club.name} (Favorit)` : club.name}
                        className="flex flex-col items-center gap-1.5 text-center hover:underline"
                      >
                        <ClubLogo name={club.name} {...(club.logo ? { logo: club.logo } : {})} />
                        <span>
                          {favorites?.has(club.id) && (
                            <StarIcon filled className="mr-0.5 inline size-3 text-court-soft" />
                          )}
                          {club.name}
                        </span>
                        {start && club.geo && (
                          <span className="font-normal text-ink-muted">
                            {formatDistance(distanceKm(start, club.geo))}
                          </span>
                        )}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>{children}</tbody>
            </table>
          </div>
        )}
        {withoutData.length > 0 && (
          <p className="mt-4 text-sm text-ink-muted">
            Ohne Online-Daten in diesem Zeitraum (Saisonpause oder kein Buchungssystem):{" "}
            {withoutData.map((club, index) => (
              <span key={club.id}>
                {index > 0 && ", "}
                {club.website ? (
                  <a
                    href={club.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent underline-offset-2 hover:underline"
                  >
                    {club.name}
                  </a>
                ) : (
                  club.name
                )}
              </span>
            ))}
          </p>
        )}
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-muted">
          <span>
            <span className="mr-1.5 inline-block h-3 w-6 rounded-sm bg-ball align-middle" />
            frei (Anzahl Plätze, frühester Beginn)
          </span>
          <span>
            <span className="mr-1.5 inline-block h-3 w-6 rounded-sm bg-track align-middle" />
            belegt
          </span>
          <span>– außerhalb der Saison oder nicht online</span>
          <span>? konnte nicht geladen werden</span>
        </p>
      </main>
    </>
  );
}

const cellBase =
  "flex h-14 flex-col items-center justify-center rounded-md px-1 text-center leading-tight";

/** Inhalt einer Zelle der Wochenübersicht. */
export function CellContent({ cell }: { cell: WeekCell }) {
  switch (cell.state) {
    case "free":
      return (
        <span className={`${cellBase} bg-ball text-on-ball group-hover:bg-ball-strong`}>
          <span className="text-lg font-bold font-stretch-condensed">
            {cell.courts === 1 ? "1 Platz" : `${cell.courts} Plätze`}
          </span>
          <span className="text-xs">ab {formatTime(cell.earliest!)}</span>
        </span>
      );
    case "full":
      return <span className={`${cellBase} bg-track text-xs text-ink-muted`}>belegt</span>;
    case "closed":
      return <span className={`${cellBase} text-ink-muted`}>–</span>;
    case "unknown":
      return (
        <span
          className={`${cellBase} bg-warning-soft font-semibold text-warning`}
          title="Konnte nicht geladen werden"
        >
          ?
        </span>
      );
  }
}

interface DayHeaderProps {
  date: IsoDate;
  today: IsoDate;
  /** Optionaler Link für die Tagesbeschriftung. */
  href?: string;
}

/** Zeilenkopf mit Tagesbeschriftung; Wochenenden sind farblich abgesetzt. */
export function DayHeader({ date, today, href }: DayHeaderProps) {
  const weekend = isoWeekday(date) >= 6;
  const label = shortDayLabel(date, today);
  return (
    <th
      scope="row"
      className={`sticky left-0 z-10 bg-surface-raised px-2 text-left font-semibold whitespace-nowrap font-stretch-condensed ${weekend ? "text-court-soft" : "text-ink"}`}
    >
      {href ? (
        <Link href={href} className="underline-offset-2 hover:underline">
          {label}
        </Link>
      ) : (
        label
      )}
    </th>
  );
}

interface WeekRowProps {
  date: IsoDate;
  today: IsoDate;
  clubs: Club[];
  query: AvailabilityQuery;
  load: Promise<DayAvailability>;
}

/** Eine Tageszeile; wartet auf die Tagesdaten (Server-Komponente, gestreamt). */
export async function WeekRow({ date, today, clubs, query, load }: WeekRowProps) {
  const day = applyQuery(await load, query);
  const byId = new Map(day.clubs.map((club) => [club.club.id, club]));
  return (
    <tr>
      <DayHeader date={date} today={today} />
      {clubs.map((club) => {
        const cell = weekCell(byId.get(club.id));
        const label = `${club.name}, ${shortDayLabel(date, today)}`;
        return (
          <td key={club.id} className="p-0">
            {cell.state === "closed" ? (
              <CellContent cell={cell} />
            ) : (
              <Link
                href={`${queryHref({ ...query, date }, today)}#${club.id}`}
                aria-label={`${label}: ${cell.state === "free" ? `${cell.courts} frei ab ${formatTime(cell.earliest!)}` : cell.state === "full" ? "belegt" : "unbekannt"}`}
                className="group block rounded-md focus-visible:outline-2 focus-visible:outline-court"
              >
                <CellContent cell={cell} />
              </Link>
            )}
          </td>
        );
      })}
    </tr>
  );
}

interface WeekRowLoadingProps {
  date: IsoDate;
  today: IsoDate;
  /** Schlüssel der Spalten (Vereine bzw. Anlagen). */
  columns: readonly string[];
}

/** Platzhalter, solange ein Tag lädt. */
export function WeekRowLoading({ date, today, columns }: WeekRowLoadingProps) {
  return (
    <tr aria-busy="true">
      <DayHeader date={date} today={today} />
      {columns.map((column) => (
        <td key={column} className="p-0">
          <span
            className={`${cellBase} animate-pulse bg-neutral-soft text-xs text-ink-muted motion-reduce:animate-none`}
          >
            lädt …
          </span>
        </td>
      ))}
    </tr>
  );
}
