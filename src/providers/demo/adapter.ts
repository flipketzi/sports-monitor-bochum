import type { ProviderId } from "@/config/sources";
import type { DaySchedule, Occupancy, SlotPrice } from "@/domain/model";
import type { IsoDate } from "@/domain/time";
import type { AdapterMap, ProviderAdapter } from "../types";

/**
 * Demo-Modus (`SPORTS_MONITOR_DEMO=1`): erfundene, aber deterministische Belegungen ohne
 * einen einzigen Netzwerkzugriff – für E2E-Tests und Vorführungen. Gleiche Quelle und
 * gleicher Tag ergeben immer denselben Plan.
 */

const OPENING = { start: 7 * 60, end: 22 * 60 };
const COURTS = ["Platz 1", "Platz 2", "Platz 3"];
/** Anteil belegter Stunden in Prozent. */
const BUSY_PERCENT = 55;

/** FNV-1a – klein, schnell, deterministisch. */
export function hash(text: string): number {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 0x01000193);
  }
  return value >>> 0;
}

export function demoSchedule(sourceKey: string, date: IsoDate, withPrices: boolean): DaySchedule {
  const courts = COURTS.map((name, index) => ({ id: String(index + 1), name }));
  const occupancies: Occupancy[] = [];
  const prices: SlotPrice[] = [];
  for (const court of courts) {
    for (let start = OPENING.start; start < OPENING.end; start += 60) {
      const slot = { courtId: court.id, start, end: start + 60 };
      if (hash(`${sourceKey}|${date}|${court.id}|${start}`) % 100 < BUSY_PERCENT) {
        occupancies.push({ ...slot, kind: "booking" });
      } else if (withPrices) {
        prices.push({ ...slot, cents: start < 17 * 60 ? 1900 : 2300 });
      }
    }
  }
  return {
    date,
    courts,
    opening: OPENING,
    slotMinutes: 60,
    occupancies,
    ...(withPrices ? { prices } : {}),
  };
}

function demoAdapter<P extends ProviderId>(provider: P, withPrices = false): ProviderAdapter<P> {
  return {
    provider,
    fetchDay: async (source, date) => demoSchedule(JSON.stringify(source), date, withPrices),
    bookingUrl: (_source, date) => `https://example.invalid/demo/${provider}?date=${date}`,
    bookingUrlHasDate: true,
  };
}

export const demoAdapters: AdapterMap = {
  ebusy: demoAdapter("ebusy"),
  bookandplay: demoAdapter("bookandplay", true),
  activecourt: demoAdapter("activecourt"),
};
