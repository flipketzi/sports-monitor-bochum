import type { Club } from "@/config/schema";
import type { FacilitySource, ProviderId } from "@/config/sources";
import type { DaySchedule } from "@/domain/model";
import type { IsoDate } from "@/domain/time";
import { activeCourtAdapter } from "./activecourt/adapter";
import { bookAndPlayAdapter } from "./bookandplay/adapter";
import { ebusyAdapter } from "./ebusy/adapter";
import type { AdapterMap, FetchContext, ProviderAdapter } from "./types";

/**
 * Alle angebundenen Plattformen. Ein neuer Adapter wird nur hier eingetragen;
 * Quellen ohne Eintrag erscheinen automatisch als Link („nicht angebunden“).
 */
export const defaultAdapters: AdapterMap = {
  ebusy: ebusyAdapter,
  bookandplay: bookAndPlayAdapter,
  activecourt: activeCourtAdapter,
};

/** Ein an eine konkrete Quelle gebundener Adapter. */
export interface BoundAdapter {
  provider: ProviderId;
  fetchDay(date: IsoDate, ctx: FetchContext): Promise<DaySchedule>;
  bookingUrl(date: IsoDate): string;
  bookingUrlHasDate: boolean;
  prefetchDays?(dates: readonly IsoDate[], ctx: FetchContext): Promise<void>;
}

export function bindAdapter(
  adapters: AdapterMap,
  source: FacilitySource,
): BoundAdapter | undefined {
  // Die Map ist über `provider` typisiert; der Cast verbindet Quelle und passenden Adapter.
  const adapter = adapters[source.provider] as ProviderAdapter | undefined;
  if (!adapter) return undefined;
  return {
    provider: source.provider,
    fetchDay: (date, ctx) => adapter.fetchDay(source as never, date, ctx),
    bookingUrl: (date) => adapter.bookingUrl(source as never, date),
    bookingUrlHasDate: adapter.bookingUrlHasDate,
    ...(adapter.prefetchDays
      ? { prefetchDays: (dates, ctx) => adapter.prefetchDays!(source as never, dates, ctx) }
      : {}),
  };
}

/** Link für Quellen ohne Adapter: Buchungsseite der Quelle, sonst Vereinswebsite. */
export function fallbackBookingUrl(
  source: FacilitySource,
  club: Pick<Club, "website">,
): string | undefined {
  if ("url" in source && source.url) return source.url;
  return club.website;
}
