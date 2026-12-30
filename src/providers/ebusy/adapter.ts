import type { DaySchedule } from "@/domain/model";
import { isoWeekday, type IsoDate } from "@/domain/time";
import type { HttpResponse } from "@/server/http/http-client";
import { LoginRequiredError, UnexpectedFormatError } from "../errors";
import type { FetchContext, ProviderAdapter } from "../types";
import { parseLayout } from "./parse-layout";
import { parseReservations } from "./parse-reservations";
import type { EbusySource } from "./source";
import { isLoginRedirect, moduleUrl, RESERVATION_HEADERS, reservationsUrl } from "./urls";

/** Platzliste und Öffnungszeiten ändern sich selten → lange zwischenspeichern. */
export const LAYOUT_TTL_MS = 12 * 60 * 60 * 1000;

function ensurePublic(response: HttpResponse): HttpResponse {
  if (isLoginRedirect(response.url)) throw new LoginRequiredError(response.url);
  return response;
}

async function loadLayout(source: EbusySource, date: IsoDate, { http, cache }: FetchContext) {
  // Pro Wochentag, da Öffnungszeiten am Wochenende abweichen können.
  const key = `ebusy:layout:${source.host}${source.path}:${isoWeekday(date)}`;
  const result = await cache.getOrLoad(key, LAYOUT_TTL_MS, async () => {
    const response = ensurePublic(await http.get(moduleUrl(source, date)));
    return parseLayout(response.body);
  });
  return result.value;
}

async function loadOccupancies(source: EbusySource, date: IsoDate, { http }: FetchContext) {
  const response = ensurePublic(
    await http.get(reservationsUrl(source, date), { headers: RESERVATION_HEADERS }),
  );
  if (!response.contentType.includes("json")) {
    throw new UnexpectedFormatError(
      `eBuSy: JSON erwartet, erhalten: ${response.contentType || "?"}`,
    );
  }
  let json: unknown;
  try {
    json = JSON.parse(response.body);
  } catch (error) {
    throw new UnexpectedFormatError("eBuSy: ungültiges JSON", { cause: error });
  }
  return parseReservations(json, date);
}

export const ebusyAdapter: ProviderAdapter<"ebusy"> = {
  provider: "ebusy",

  bookingUrl: moduleUrl,
  bookingUrlHasDate: true,

  async fetchDay(source, date, ctx): Promise<DaySchedule> {
    const layout = await loadLayout(source, date, ctx);
    const occupancies = await loadOccupancies(source, date, ctx);
    const courtIds = new Set(layout.courts.map((court) => court.id));
    return {
      date,
      courts: layout.courts,
      opening: layout.opening,
      slotMinutes: layout.slotMinutes,
      occupancies: occupancies.filter((occupancy) => courtIds.has(occupancy.courtId)),
    };
  },
};
