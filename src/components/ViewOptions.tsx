import type { Place } from "@/config/schema";
import type { Favorites } from "@/domain/favorites";
import type { StartPoint } from "@/domain/geo";
import { queryHref, type AvailabilityQuery } from "@/domain/query";
import type { IsoDate } from "@/domain/time";
import { FavoriteFilter } from "./Favorites";
import { LocateButton } from "./LocateButton";
import { SegmentedLinks } from "./Segmented";

/** Startpunkt plus die Server-Aktion zum Setzen (als Prop, damit Komponenten testbar bleiben). */
export interface LocationControl {
  start?: StartPoint | undefined;
  places: readonly Place[];
  setStart: (form: FormData) => Promise<void>;
}

interface ViewOptionsProps {
  query: AvailabilityQuery;
  today: IsoDate;
  path: string;
  favorites?: Favorites | undefined;
  location?: LocationControl | undefined;
  /** Beschriftung der Standardsortierung (Tagesansicht: meiste freie Zeit). */
  freeSortLabel?: string;
  /** Sortierung nach Preis anbieten (nur in der Tagesansicht sinnvoll). */
  priceSort?: boolean;
}

const fieldClass =
  "min-w-0 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:outline-2 focus:outline-accent";

function StartPointControl({ location }: { location: LocationControl }) {
  const { start, places, setStart } = location;
  return (
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-full border border-line px-3 py-1 text-sm text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent">
        Startpunkt:
        <span className="font-semibold text-ink">{start?.label ?? "nicht gesetzt"}</span>
      </summary>
      <div className="absolute left-0 z-20 mt-2 w-80 space-y-3 rounded-xl border border-line bg-surface-raised p-4 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.45)]">
        <form action={setStart} className="flex gap-2">
          <label className="sr-only" htmlFor="start-place">
            Stadtteil
          </label>
          <select id="start-place" name="place" className={`${fieldClass} flex-1`} defaultValue="">
            <option value="" disabled>
              Stadtteil wählen
            </option>
            {places.map((place) => (
              <option key={place.id} value={place.id}>
                {place.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-lg bg-ball px-3 py-2 text-sm font-bold text-on-ball hover:bg-ball-strong focus-visible:outline-2 focus-visible:outline-court"
          >
            Übernehmen
          </button>
        </form>
        <LocateButton setStart={setStart} />
        {start && (
          <form action={setStart}>
            <input type="hidden" name="clear" value="1" />
            <button
              type="submit"
              className="text-xs text-ink-muted underline-offset-2 hover:underline"
            >
              Startpunkt entfernen
            </button>
          </form>
        )}
        <p className="text-xs text-ink-muted">
          Entfernungen sind Luftlinie. Der Startpunkt bleibt in diesem Browser.
        </p>
      </div>
    </details>
  );
}

/** Werkzeugleiste über den Ergebnissen: Favoriten, Sortierung, Startpunkt. */
export function ViewOptions({
  query,
  today,
  path,
  favorites,
  location,
  freeSortLabel = "Meiste freie Zeit",
  priceSort = false,
}: ViewOptionsProps) {
  const sort = query.sort === "price" && !priceSort ? "free" : query.sort;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {favorites && (
        <FavoriteFilter query={query} today={today} path={path} count={favorites.size} />
      )}
      {(location || priceSort) && (
        <SegmentedLinks
          label="Sortierung"
          options={[
            {
              key: "free",
              href: queryHref({ ...query, sort: "free" }, today, path),
              label: freeSortLabel,
              current: sort === "free" || (sort === "distance" && !location?.start),
            },
            ...(location
              ? [
                  {
                    key: "distance",
                    href: queryHref({ ...query, sort: "distance" }, today, path),
                    label: "Nächste zuerst",
                    current: sort === "distance" && location.start !== undefined,
                    disabled: !location.start,
                    ...(location.start ? {} : { title: "Erst einen Startpunkt wählen" }),
                  },
                ]
              : []),
            ...(priceSort
              ? [
                  {
                    key: "price",
                    href: queryHref({ ...query, sort: "price" }, today, path),
                    label: "Günstigste zuerst",
                    current: sort === "price",
                    title: "Nur Vereine, deren Buchungssystem Preise zeigt",
                  },
                ]
              : []),
          ]}
        />
      )}
      {location && <StartPointControl location={location} />}
    </div>
  );
}
