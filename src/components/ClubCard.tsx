import type { ClubAvailability } from "@/domain/availability";
import type { TimeRange } from "@/domain/model";
import { ClubLogo } from "./ClubLogo";
import { FacilitySection } from "./FacilitySection";

interface ClubCardProps {
  availability: ClubAvailability;
  timeZone: string;
  axis?: TimeRange;
}

/** Eine Zeile der Platztafel: links der Verein, rechts seine Plätze mit Zeitleisten. */
export function ClubCard({ availability, timeZone, axis }: ClubCardProps) {
  const { club, facilities } = availability;
  return (
    <article
      aria-labelledby={`${club.id}-heading`}
      className="grid gap-4 rounded-xl border border-line bg-surface-raised p-4 sm:p-5 lg:grid-cols-[16rem_1fr] lg:gap-8"
    >
      <header className="flex items-start gap-3 lg:flex-col">
        <ClubLogo name={club.name} {...(club.logo ? { logo: club.logo } : {})} />
        <div className="min-w-0">
          <h2
            id={`${club.id}-heading`}
            className="text-xl leading-tight font-bold font-stretch-condensed text-ink"
          >
            {club.website ? (
              <a
                href={club.website}
                target="_blank"
                rel="noopener noreferrer"
                className="underline-offset-2 hover:underline"
              >
                {club.name}
              </a>
            ) : (
              club.name
            )}
          </h2>
          <p className="mt-0.5 text-sm text-ink-muted">{club.address ?? club.district}</p>
        </div>
      </header>
      <div className="min-w-0 divide-y divide-line">
        {facilities.map((facility) => (
          <FacilitySection
            key={facility.facility.id}
            availability={facility}
            timeZone={timeZone}
            {...(axis ? { axis } : {})}
          />
        ))}
      </div>
    </article>
  );
}
