import type { IsoDate } from "@/domain/time";
import { toEbusyDate } from "./dates";
import type { EbusySource } from "./source";

function build(source: EbusySource, params: Record<string, string>): string {
  const url = new URL(`https://${source.host}${source.path}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return url.toString();
}

/** Öffentliche Modulseite (HTML) für einen Tag – zugleich der Buchungslink. */
export function moduleUrl(source: EbusySource, date: IsoDate): string {
  return build(source, { currentDate: toEbusyDate(date) });
}

/**
 * Belegungsdaten (JSON). Dieselbe URL wie die Modulseite; eBuSy liefert JSON, wenn die
 * Anfrage als XHR gekennzeichnet ist (siehe `RESERVATION_HEADERS`).
 */
export function reservationsUrl(source: EbusySource, date: IsoDate): string {
  return build(source, { timestamp: "", selectedDate: toEbusyDate(date) });
}

export const RESERVATION_HEADERS = {
  Accept: "application/json, text/javascript, */*; q=0.01",
  "X-Requested-With": "XMLHttpRequest",
} as const;

/** eBuSy leitet geschützte Module auf die Startseite mit Login-Dialog um. */
export function isLoginRedirect(finalUrl: string): boolean {
  return /[?&]triggerModal=[^&]*login/i.test(finalUrl);
}
