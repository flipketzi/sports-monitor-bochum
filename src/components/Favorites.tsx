import type { Favorites } from "@/domain/favorites";
import { queryHref, type AvailabilityQuery } from "@/domain/query";
import type { IsoDate } from "@/domain/time";
import { StarIcon } from "./art";
import { SegmentedLinks } from "./Segmented";

/** Favoriten des Browsers plus die Server-Aktion zum Umschalten (als Prop, damit Komponenten testbar bleiben). */
export interface FavoriteControl {
  favorites: Favorites;
  toggle: (clubId: string) => Promise<void>;
}

interface FavoriteButtonProps {
  clubId: string;
  clubName: string;
  control: FavoriteControl;
  /** "light" für helle Flächen, "dark" für den grünen Kopfbereich. */
  tone?: "light" | "dark";
}

/** Stern-Schalter; ein normales Formular mit Server-Aktion, funktioniert auch ohne JavaScript. */
export function FavoriteButton({ clubId, clubName, control, tone = "light" }: FavoriteButtonProps) {
  const active = control.favorites.has(clubId);
  const colors =
    tone === "dark"
      ? "text-court-line/70 hover:text-ball aria-pressed:text-ball"
      : "text-ink-muted hover:text-court-soft aria-pressed:text-court-soft";
  return (
    <form action={control.toggle.bind(null, clubId)} className="inline-flex">
      <button
        type="submit"
        aria-pressed={active}
        title={active ? "Aus den Favoriten entfernen" : "Als Favorit merken"}
        className={`grid size-9 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-accent ${colors}`}
      >
        <StarIcon filled={active} className="size-6" />
        <span className="sr-only">{`${clubName} als Favorit`}</span>
      </button>
    </form>
  );
}

interface FavoriteFilterProps {
  query: AvailabilityQuery;
  today: IsoDate;
  /** Zielseite der Links, z. B. "/" oder "/woche". */
  path: string;
  count: number;
}

/** Umschalter „Alle Vereine / Nur Favoriten“ (Teil der URL wie alle Filter). */
export function FavoriteFilter({ query, today, path, count }: FavoriteFilterProps) {
  return (
    <SegmentedLinks
      label="Favoriten"
      options={[
        {
          key: "all",
          href: queryHref({ ...query, favorites: "all" }, today, path),
          label: "Alle Vereine",
          current: query.favorites === "all",
        },
        {
          key: "only",
          href: queryHref({ ...query, favorites: "only" }, today, path),
          label: (
            <>
              <StarIcon filled className="size-3.5" />
              {`Nur Favoriten (${count})`}
            </>
          ),
          current: query.favorites === "only",
        },
      ]}
    />
  );
}
