import Link from "next/link";
import type { ReactNode } from "react";
import type { Club, Facility } from "@/config/schema";
import type { ClubAvailability, DayAvailability } from "@/domain/availability";
import { applyQuery } from "@/domain/filters";
import { queryHref, type AvailabilityQuery } from "@/domain/query";
import type { IsoDate } from "@/domain/time";
import { distanceKm, formatDistance, routeUrl, type StartPoint } from "@/domain/geo";
import type { RainHour } from "@/domain/weather";
import { weekCell } from "@/domain/week";
import { ExternalIcon, IndoorIcon, OutdoorIcon } from "./art";
import { ClubCard } from "./ClubCard";
import { ClubLogo } from "./ClubLogo";
import { FavoriteButton, type FavoriteControl } from "./Favorites";
import {
  formatSeason,
  GUEST_LABELS,
  KIND_LABELS,
  PROVIDER_LABELS,
  relativeDayLabel,
} from "./format";
import { SiteHeader } from "./SiteHeader";
import { CellContent, DayHeader } from "./WeekView";

interface ClubDetailViewProps {
  club: Club;
  /** Tagesdaten des Vereins für `query.date` (bereits gefiltert). */
  day: ClubAvailability | undefined;
  query: AvailabilityQuery;
  today: IsoDate;
  timeZone: string;
  favorites?: FavoriteControl;
  start?: StartPoint | undefined;
  rain?: RainHour[] | undefined;
  /** Zeilen der 14-Tage-Übersicht (gestreamt, siehe `ClubWeekRow`). */
  children: ReactNode;
}

function FacilityFacts({ facility }: { facility: Facility }) {
  const KindIcon = facility.kind === "indoor" ? IndoorIcon : OutdoorIcon;
  const facts = [
    KIND_LABELS[facility.kind] === facility.label ? undefined : KIND_LABELS[facility.kind],
    facility.surface,
    facility.season ? `Saison ${formatSeason(facility.season)}` : "ganzjährig",
    PROVIDER_LABELS[facility.source.provider] ?? facility.source.provider,
  ].filter(Boolean);
  return (
    <li className="rounded-xl border border-line bg-surface-raised p-4">
      <h3 className="flex items-center gap-2 text-lg font-bold font-stretch-condensed">
        <KindIcon className="size-5 text-court-soft" />
        {facility.label}
      </h3>
      <p className="mt-1 text-sm text-ink-muted">{facts.join(", ")}</p>
      <p className="mt-2 text-sm">
        <span className="font-semibold">{GUEST_LABELS[facility.guests.access]}</span>
        {facility.guests.registrationRequired && " – Registrierung im Buchungssystem nötig"}
      </p>
      {facility.guests.note && (
        <p className="mt-1 text-sm text-ink-muted">{facility.guests.note}</p>
      )}
    </li>
  );
}

/** Vereinsseite: Steckbrief, Anlagen mit Gastregeln, Tagesansicht und 14 Tage im Überblick. */
export function ClubDetailView({
  club,
  day,
  query,
  today,
  timeZone,
  favorites,
  start,
  rain,
  children,
}: ClubDetailViewProps) {
  const axis = { start: query.fromHour * 60, end: query.toHour * 60 };
  return (
    <>
      <SiteHeader
        title={club.name}
        subtitle={club.address ?? club.district}
        image={<ClubLogo name={club.name} {...(club.logo ? { logo: club.logo } : {})} />}
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
          {favorites && (
            <FavoriteButton clubId={club.id} clubName={club.name} control={favorites} tone="dark" />
          )}
          {club.website && (
            <a
              href={club.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-ball underline-offset-2 hover:underline"
            >
              Website des Vereins
              <ExternalIcon className="size-3.5" />
            </a>
          )}
          {club.geo && (
            <a
              href={routeUrl(club.geo)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-court-line/80 underline-offset-2 hover:underline"
            >
              {start
                ? `Route (${formatDistance(distanceKm(start, club.geo))} ab ${start.label})`
                : "Route"}
              <ExternalIcon className="size-3.5" />
            </a>
          )}
          {club.phone && <span className="text-court-line/80">Telefon {club.phone}</span>}
          <Link
            href={`${queryHref(query, today)}#${club.id}`}
            className="text-court-line/80 underline-offset-2 hover:underline"
          >
            In der Tagesübersicht zeigen
          </Link>
        </div>
      </SiteHeader>

      <main className="mx-auto max-w-[100rem] space-y-8 px-4 py-6 sm:px-8">
        {club.notes && <p className="max-w-prose text-sm text-ink-muted">{club.notes}</p>}

        <section aria-labelledby="anlagen">
          <h2 id="anlagen" className="mb-3 text-2xl font-bold font-stretch-condensed">
            Anlagen und Gastregeln
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {club.facilities.map((facility) => (
              <FacilityFacts key={facility.id} facility={facility} />
            ))}
          </ul>
        </section>

        <section aria-labelledby="tag">
          <h2 id="tag" className="mb-3 text-2xl font-bold font-stretch-condensed">
            {relativeDayLabel(query.date, today)}, {query.fromHour}–{query.toHour} Uhr
          </h2>
          {day ? (
            <ClubCard availability={day} timeZone={timeZone} axis={axis} rain={rain} />
          ) : (
            <p className="text-ink-muted">Für diesen Tag liegen keine Daten vor.</p>
          )}
        </section>

        <section aria-labelledby="vorschau">
          <h2 id="vorschau" className="mb-3 text-2xl font-bold font-stretch-condensed">
            Die nächsten 14 Tage
          </h2>
          <div className="w-fit max-w-full overflow-x-auto rounded-xl border border-line bg-surface-raised">
            <table className="border-separate border-spacing-1 text-sm">
              <caption className="sr-only">Freie Plätze je Tag und Anlage</caption>
              <thead>
                <tr>
                  <th scope="col" className="sticky left-0 z-10 bg-surface-raised px-2 text-left">
                    <span className="sr-only">Tag</span>
                  </th>
                  {club.facilities.map((facility) => (
                    <th
                      key={facility.id}
                      scope="col"
                      className="min-w-44 px-1 py-2 text-xs font-semibold"
                    >
                      {facility.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>{children}</tbody>
            </table>
          </div>
        </section>
      </main>
    </>
  );
}

interface ClubWeekRowProps {
  club: Club;
  date: IsoDate;
  today: IsoDate;
  query: AvailabilityQuery;
  load: Promise<DayAvailability>;
}

/** Eine Tageszeile der 14-Tage-Übersicht eines Vereins (je Anlage eine Zelle). */
export async function ClubWeekRow({ club, date, today, query, load }: ClubWeekRowProps) {
  const entry = applyQuery(await load, query).clubs.find((c) => c.club.id === club.id);
  return (
    <tr>
      <DayHeader
        date={date}
        today={today}
        href={queryHref({ ...query, date }, today, `/verein/${club.id}`)}
      />
      {club.facilities.map((facility) => {
        const availability = entry?.facilities.find((f) => f.facility.id === facility.id);
        const cell = weekCell(
          entry && availability ? { ...entry, facilities: [availability] } : undefined,
        );
        return (
          <td key={facility.id} className="p-0">
            <CellContent cell={cell} />
          </td>
        );
      })}
    </tr>
  );
}
