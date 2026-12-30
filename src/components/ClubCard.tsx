import type { ClubAvailability } from "@/domain/availability";
import { FacilitySection } from "./FacilitySection";

interface ClubCardProps {
  availability: ClubAvailability;
  timeZone: string;
}

export function ClubCard({ availability, timeZone }: ClubCardProps) {
  const { club, facilities } = availability;
  return (
    <article
      aria-labelledby={`${club.id}-heading`}
      className="rounded-2xl border border-line bg-surface-raised p-4 shadow-sm"
    >
      <header className="mb-3">
        <h2 id={`${club.id}-heading`} className="text-lg font-bold text-ink">
          {club.website ? (
            <a
              href={club.website}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              {club.name}
            </a>
          ) : (
            club.name
          )}
        </h2>
        <p className="text-sm text-ink-muted">{club.address ?? club.district}</p>
      </header>
      <div className="space-y-3">
        {facilities.map((facility) => (
          <FacilitySection key={facility.facility.id} availability={facility} timeZone={timeZone} />
        ))}
      </div>
    </article>
  );
}
