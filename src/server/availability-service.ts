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
import type { Cache } from "./cache";
import { mapWithConcurrency } from "./concurrency";
import type { HttpClient } from "./http/http-client";
import { silentLogger, type Logger } from "./logger";

/** Cache-Dauer der Tagesbelegung: kurz für heute/morgen, länger für spätere Tage. */
export function scheduleTtlMs(date: IsoDate, today: IsoDate): number {
  const minutes = diffDays(today, date) <= 1 ? 10 : 30;
  return minutes * 60 * 1000;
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

  constructor(private readonly deps: AvailabilityServiceDeps) {
    this.now = deps.now ?? (() => new Date());
    this.logger = deps.logger ?? silentLogger;
  }

  get registry(): Registry {
    return this.deps.registry;
  }

  /** Aktueller Tag in der Zeitzone der Stadt. */
  today(): IsoDate {
    return this.zonedNow().date;
  }

  async getDay(date: IsoDate): Promise<DayAvailability> {
    const now = this.zonedNow();
    const offset = diffDays(now.date, date);
    if (offset < 0 || offset > MAX_DAYS_AHEAD) {
      throw new RangeError(`Datum ${date} liegt außerhalb von heute bis +${MAX_DAYS_AHEAD} Tage`);
    }

    const { clubs } = this.deps.registry;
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
      adapter.fetchDay(date, ctx),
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
