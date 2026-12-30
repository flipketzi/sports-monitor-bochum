import type { ClubAvailability } from "@/domain/availability";
import Link from "next/link";
import { distanceKm, formatDistance, routeUrl, type StartPoint } from "@/domain/geo";
import type { TimeRange } from "@/domain/model";
import type { RainHour } from "@/domain/weather";
import { ExternalIcon } from "./art";
import { ClubLogo } from "./ClubLogo";
import { FacilitySection } from "./FacilitySection";
import { FavoriteButton, type FavoriteControl } from "./Favorites";

interface ClubCardProps {
  availability: ClubAvailability;
  timeZone: string;
  axis?: TimeRange;
  /** Fehlt sie, gibt es keinen Stern (z. B. in Tests oder eingebetteten Ansichten). */
  favorites?: FavoriteControl;
  /** Startpunkt für die Entfernungsangabe. */
  start?: StartPoint | undefined;
  /** Regenvorhersage des Tages – wird nur an Freiplätze weitergegeben. */
  rain?: RainHour[] | undefined;
}

/** Eine Zeile der Platztafel: links der Verein, rechts seine Plätze mit Zeitleisten. */
export function ClubCard({ availability, timeZone, axis, favorites, start, rain }: ClubCardProps) {
  const { club, facilities } = availability;
  const distance = start && club.geo ? distanceKm(start, club.geo) : undefined;
  return (
    <article
      id={club.id}
      aria-labelledby={`${club.id}-heading`}
      className="scroll-mt-4 grid gap-4 rounded-xl border border-line bg-surface-raised p-4 sm:p-5 lg:grid-cols-[16rem_1fr] lg:gap-8"
    >
      <header className="flex items-start gap-3 lg:flex-col">
        <ClubLogo name={club.name} {...(club.logo ? { logo: club.logo } : {})} />
        <div className="min-w-0 flex-1 lg:w-full">
          <div className="flex items-start justify-between gap-2">
            <h2
              id={`${club.id}-heading`}
              className="text-xl leading-tight font-bold font-stretch-condensed text-ink"
            >
              <Link href={`/verein/${club.id}`} className="underline-offset-2 hover:underline">
                {club.name}
              </Link>
            </h2>
            {favorites && (
              <FavoriteButton clubId={club.id} clubName={club.name} control={favorites} />
            )}
          </div>
          <p className="mt-0.5 text-sm text-ink-muted">{club.address ?? club.district}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            {distance !== undefined && (
              <span className="font-semibold text-ink" title={`Luftlinie ab ${start!.label}`}>
                {formatDistance(distance)}
              </span>
            )}
            {club.geo && (
              <a
                href={routeUrl(club.geo)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-accent underline-offset-2 hover:underline"
              >
                Route
                <ExternalIcon className="size-3" />
              </a>
            )}
            {club.website && (
              <a
                href={club.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-accent underline-offset-2 hover:underline"
              >
                Website
                <ExternalIcon className="size-3" />
              </a>
            )}
          </p>
        </div>
      </header>
      <div className="min-w-0 divide-y divide-line">
        {facilities.map((facility) => (
          <FacilitySection
            key={facility.facility.id}
            availability={facility}
            timeZone={timeZone}
            {...(axis ? { axis } : {})}
            rain={facility.facility.kind === "outdoor" ? rain : undefined}
          />
        ))}
      </div>
    </article>
  );
}
