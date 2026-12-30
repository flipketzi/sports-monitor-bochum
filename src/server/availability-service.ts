import { isInSeason } from "@/config/season";
import type { Club, Facility, Registry } from "@/config/schema";
import type {
  ClubAvailability,
  DayAvailability,
  FacilityAvailability,
  FacilityInfo,
  FacilityStatus,
} from "@/domain/availability";
import { MAX_DAYS_AHEAD } from "@/domain/query";
import { computeFreeTimes } from "@/domain/slots";
import { diffDays, zonedNow, type IsoDate, type ZonedNow } from "@/domain/time";
import { ProviderError } from "@/providers/errors";
import { bindAdapter, fallbackBookingUrl, type BoundAdapter } from "@/providers/registry";
import type { AdapterMap } from "@/providers/types";
import { MemoryCache, type Cache } from "./cache";
import { mapWithConcurrency } from "./concurrency";
import type { HttpClient } from "./http/http-client";
import { silentLogger, type Logger } from "./logger";
import { classifyError, SourceHealth, type HealthEntry } from "./source-health";

/** Cache-Dauer der Tagesbelegung: kurz für heute/morgen, länger für spätere Tage. */
export function scheduleTtlMs(date: IsoDate, today: IsoDate): number {
  const minutes = diffDays(today, date) <= 1 ? 10 : 30;
  return minutes * 60 * 1000;
}

/** Optionale Einschränkung eines Abrufs, z. B. für die Vereinsdetailseite. */
export interface LoadScope {
  /** Nur diese Vereine laden (Standard: alle). */
  clubIds?: readonly string[];
}

export interface AvailabilityServiceDeps {
  registry: Registry;
  adapters: AdapterMap;
  http: HttpClient;
  cache: Cache;
  now?: () => Date;
  /** Wie viele Facilities parallel abgefragt werden. */
  concurrency?: number;
  logger?: Logger;
  /** Zustand der Quellen für die Statusseite. */
  health?: SourceHealth;
}

/** Eine live angebundene Quelle mit ihrem letzten Abrufergebnis. */
export interface SourceStatus {
  club: { id: string; name: string };
  facility: { id: string; label: string; kind: Facility["kind"] };
  provider: string;
  /** Liegt heute in der Saison der Facility? */
  inSeason: boolean;
  health?: HealthEntry;
}

function toFacilityInfo({ source, ...facility }: Facility): FacilityInfo {
  return { ...facility, provider: source.provider };
}

/**
 * Bündelt die Verfügbarkeit aller Vereine für einen Tag.
 * Fehler einzelner Quellen werden isoliert und als Status gemeldet.
 */
export class AvailabilityService {
  private readonly now: () => Date;
  private readonly logger: Logger;
  private readonly health: SourceHealth;

  constructor(private readonly deps: AvailabilityServiceDeps) {
    this.now = deps.now ?? (() => new Date());
    this.logger = deps.logger ?? silentLogger;
    this.health = deps.health ?? new SourceHealth();
  }

  /** Alle live angebundenen Quellen mit ihrem letzten Abruf (für die Statusseite). */
  sourceStatus(): SourceStatus[] {
    const today = this.today();
    return this.liveSources().map(({ club, facility, adapter }) => {
      const health = this.health.get(SourceHealth.key(club.id, facility.id));
      return {
        club: { id: club.id, name: club.name },
        facility: { id: facility.id, label: facility.label, kind: facility.kind },
        provider: adapter.provider,
        inSeason: isInSeason(facility.season, today),
        ...(health ? { health } : {}),
      };
    });
  }

  /**
   * Fragt alle Quellen, die heute in der Saison sind, einmal direkt ab – am Cache vorbei,
   * damit das Ergebnis den aktuellen Zustand der Plattformen zeigt.
   */
  async checkSources(): Promise<SourceStatus[]> {
    const today = this.today();
    const ctx = { http: this.deps.http, cache: new MemoryCache() };
    const tasks = this.liveSources()
      .filter(({ facility }) => isInSeason(facility.season, today))
      .map(
        ({ club, facility, adapter }) =>
          () =>
            this.trackedFetch(club, facility, adapter, today, ctx).catch(() => undefined),
      );
    await mapWithConcurrency(tasks, this.deps.concurrency ?? 4);
    return this.sourceStatus();
  }

  /**
   * Lädt mehrere Tage vor, wo der Anbieter das effizient kann (z. B. BookAndPlay in einer
   * Sitzung). Die Tage werden synchron angemeldet; anschließende `getDay`-Aufrufe schließen
   * sich an. Nur Tage im erlaubten Bereich und in der Saison der Facility.
   */
  prefetchDays(dates: readonly IsoDate[], scope: LoadScope = {}): Promise<void> {
    const today = this.today();
    const valid = dates.filter((date) => {
      const offset = diffDays(today, date);
      return offset >= 0 && offset <= MAX_DAYS_AHEAD;
    });
    const ctx = { http: this.deps.http, cache: this.deps.cache };
    const runs = this.liveSources(scope).flatMap(({ facility, adapter }) => {
      const inSeason = valid.filter((date) => isInSeason(facility.season, date));
      return adapter.prefetchDays && inSeason.length > 0
        ? [adapter.prefetchDays(inSeason, ctx)]
        : [];
    });
    return Promise.allSettled(runs).then(() => undefined);
  }

  /** Liefert die Facility an mindestens einem der Tage Live-Daten (Adapter + Saison)? */
  hasLiveData(facility: Facility, dates: readonly IsoDate[]): boolean {
    return (
      bindAdapter(this.deps.adapters, facility.source) !== undefined &&
      dates.some((date) => isInSeason(facility.season, date))
    );
  }

  private liveSources(scope: LoadScope = {}) {
    return this.clubsIn(scope).flatMap((club) =>
      club.facilities.flatMap((facility) => {
        const adapter = bindAdapter(this.deps.adapters, facility.source);
        return adapter ? [{ club, facility, adapter }] : [];
      }),
    );
  }

  /** Echter Abruf beim Anbieter; Ergebnis und Dauer landen im Quellenstatus. */
  private async trackedFetch(
    club: Club,
    facility: Facility,
    adapter: BoundAdapter,
    date: IsoDate,
    ctx: { http: HttpClient; cache: Cache },
  ) {
    const started = this.now();
    const entry = () => ({
      checkedAt: started.toISOString(),
      date,
      durationMs: Math.max(0, this.now().getTime() - started.getTime()),
    });
    const key = SourceHealth.key(club.id, facility.id);
    try {
      const schedule = await adapter.fetchDay(date, ctx);
      this.health.record(key, { ...entry(), outcome: "ok", courts: schedule.courts.length });
      return schedule;
    } catch (error) {
      this.health.record(key, {
        ...entry(),
        outcome: classifyError(error),
        ...(error instanceof Error ? { message: error.message } : {}),
      });
      throw error;
    }
  }

  get registry(): Registry {
    return this.deps.registry;
  }

  /** Aktueller Tag in der Zeitzone der Stadt. */
  today(): IsoDate {
    return this.zonedNow().date;
  }

  async getDay(date: IsoDate, scope: LoadScope = {}): Promise<DayAvailability> {
    const now = this.zonedNow();
    const offset = diffDays(now.date, date);
    if (offset < 0 || offset > MAX_DAYS_AHEAD) {
      throw new RangeError(`Datum ${date} liegt außerhalb von heute bis +${MAX_DAYS_AHEAD} Tage`);
    }

    const clubs = this.clubsIn(scope);
    const tasks = clubs.flatMap((club) =>
      club.facilities.map((facility) => () => this.loadFacility(club, facility, date, now)),
    );
    const results = await mapWithConcurrency(tasks, this.deps.concurrency ?? 4);

    let index = 0;
    const clubResults: ClubAvailability[] = clubs.map(({ facilities, ...club }) => ({
      club,
      facilities: facilities.map(() => results[index++]!),
    }));

    return { date, generatedAt: this.now().toISOString(), clubs: clubResults };
  }

  private clubsIn({ clubIds }: LoadScope) {
    const { clubs } = this.deps.registry;
    return clubIds ? clubs.filter((club) => clubIds.includes(club.id)) : clubs;
  }

  private zonedNow(): ZonedNow {
    return zonedNow(this.now(), this.deps.registry.timeZone);
  }

  private async loadFacility(
    club: Club,
    facility: Facility,
    date: IsoDate,
    now: ZonedNow,
  ): Promise<FacilityAvailability> {
    const adapter = bindAdapter(this.deps.adapters, facility.source);
    const bookingUrl = adapter?.bookingUrl(date) ?? fallbackBookingUrl(facility.source, club);
    const base = {
      facility: toFacilityInfo(facility),
      courts: [],
      bookingUrl,
      bookingUrlHasDate: adapter?.bookingUrlHasDate ?? false,
    };

    if (!isInSeason(facility.season, date)) return { ...base, status: "off-season" };
    if (!adapter) return { ...base, status: "unsupported" };

    try {
      return { ...base, ...(await this.fetchSchedule(club, facility, adapter, date, now)) };
    } catch (error) {
      const status: FacilityStatus =
        error instanceof ProviderError && error.code === "login-required"
          ? "login-required"
          : "error";
      this.logger.warn("Abruf fehlgeschlagen", {
        club: club.id,
        facility: facility.id,
        status,
        error: error instanceof Error ? error.name : "unknown",
      });
      return { ...base, status };
    }
  }

  private async fetchSchedule(
    club: Club,
    facility: Facility,
    adapter: BoundAdapter,
    date: IsoDate,
    now: ZonedNow,
  ) {
    const ctx = { http: this.deps.http, cache: this.deps.cache };
    const key = `schedule:${club.id}/${facility.id}:${date}`;
    const result = await this.deps.cache.getOrLoad(key, scheduleTtlMs(date, now.date), () =>
      this.trackedFetch(club, facility, adapter, date, ctx),
    );
    const schedule = result.value;
    const notBefore = date === now.date ? now.minutes : undefined;
    return {
      status: (result.stale ? "stale" : "ok") as FacilityStatus,
      courts: computeFreeTimes(schedule, { notBefore }),
      slotMinutes: schedule.slotMinutes,
      fetchedAt: new Date(result.storedAt).toISOString(),
    };
  }
}
