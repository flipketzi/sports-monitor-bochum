import * as cheerio from "cheerio";
import type { Court, DaySchedule, TimeRange } from "@/domain/model";
import { subtractRanges } from "@/domain/ranges";
import { parseTime, type IsoDate } from "@/domain/time";
import { ProviderError, UnexpectedFormatError } from "../errors";

/** Das Datum liegt außerhalb des Buchungszeitraums der Anlage. */
export class OutOfBookingRangeError extends ProviderError {
  override readonly name = "OutOfBookingRangeError";
  constructor(date: IsoDate) {
    super("out-of-range", `Active-Court: ${date} liegt außerhalb des Buchungszeitraums`);
  }
}

const RANGE_PATTERN = /(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/;

/**
 * Liest die Tagesansicht (`table.day-reservations-table-area` je Platz).
 *
 * Zellklassen: `available` = frei; `ordered`/`blocked` = belegt bzw. gesperrt,
 * `unAvailable` = nicht mehr buchbar (vergangen). Alles außer `available` gilt als belegt.
 * Kürzel der Buchenden (`.period-client-name`) werden nie gelesen.
 */
export function parseDay(html: string, date: IsoDate, ignoreCourts: readonly string[] = []) {
  const $ = cheerio.load(html);
  if ($("body").text().includes("außerhalb des verfügbaren Buchungszeitraums")) {
    throw new OutOfBookingRangeError(date);
  }
  const shownDate = $('form input[name="date"]').first().val();
  if (shownDate !== date) {
    throw new UnexpectedFormatError(
      `Active-Court: Seite zeigt ${String(shownDate ?? "kein Datum")} statt ${date}`,
    );
  }

  const courts: Court[] = [];
  const free = new Map<string, TimeRange[]>();
  const all: TimeRange[] = [];
  $("table.day-reservations-table-area").each((_, table) => {
    const name = $(table).find("th").first().text().trim();
    if (!name || ignoreCourts.includes(name)) return;
    const slots: TimeRange[] = [];
    $(table)
      .find("td")
      .each((__, cell) => {
        const match = RANGE_PATTERN.exec($(cell).find(".period-time-text").text());
        if (!match) return;
        const range = { start: parseTime(match[1]!), end: parseTime(match[2]!) };
        all.push(range);
        if ($(cell).hasClass("available")) slots.push(range);
      });
    courts.push({ id: name, name });
    free.set(name, slots);
  });
  if (courts.length === 0) throw new UnexpectedFormatError("Active-Court: keine Plätze gefunden");
  if (all.length === 0)
    throw new UnexpectedFormatError("Active-Court: kein Stundenraster gefunden");

  const opening = {
    start: Math.min(...all.map((range) => range.start)),
    end: Math.max(...all.map((range) => range.end)),
  };
  const slotMinutes = Math.min(...all.map((range) => range.end - range.start));
  const schedule: DaySchedule = {
    date,
    courts,
    opening,
    slotMinutes,
    occupancies: courts.flatMap((court) =>
      subtractRanges(opening, free.get(court.id)!).map((range) => ({
        courtId: court.id,
        ...range,
        kind: "booking" as const,
      })),
    ),
  };
  return schedule;
}
