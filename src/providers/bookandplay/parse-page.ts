import * as cheerio from "cheerio";
import type { Court, DaySchedule, Occupancy, SlotPrice, TimeRange } from "@/domain/model";
import { subtractRanges } from "@/domain/ranges";
import { parseTime, type IsoDate } from "@/domain/time";
import { UnexpectedFormatError } from "../errors";
import { absoluteUrl, updateLinkUrl } from "./urls";

export interface BookAndPlayTab {
  title: string;
  selected: boolean;
  /** Ajax-URL zum Wechseln auf diesen Reiter (nur bei nicht ausgewählten Reitern). */
  url?: string;
}

/** Inhalt einer Tagesansicht (komplette Seite oder Ajax-Fragment). */
export interface BookAndPlayPage {
  date: IsoDate;
  tabs: BookAndPlayTab[];
  /** Ajax-URL für den Folgetag; fehlt am Ende des Buchungszeitraums. */
  nextDayUrl?: string;
  /** Ajax-URL, die den Kalender zur Datumsauswahl öffnet. */
  calendarUrl?: string;
  courts: Court[];
  opening: TimeRange;
  slotMinutes: number;
  /** Freie Zeitfenster je Platz-ID. */
  free: Map<string, TimeRange[]>;
  /** Preise der freien Zeitfenster (ohne Anmeldung angezeigt); 0,00 € gilt als „unbekannt“. */
  prices: SlotPrice[];
}

const DATE_PATTERN = /(?:Mo|Di|Mi|Do|Fr|Sa|So), (\d{2})\.(\d{2})\.(\d{4})/;
const RANGE_PATTERN = /^(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/;
const FREE_PATTERN = /^(\d{1,2}:\d{2})-(\d{1,2}:\d{2}), frei\b/;
const PRICE_PATTERN = /frei:\s*(\d{1,4}),(\d{2})\s*€/;
const AJAX_UPDATER_PATTERN = /Ajax\.Updater\('[^']+',\s*'([^']+)'/;
const UPDATE_LINK_PATTERN = /AUL\.update\('([^']+)',\s*\{\},\s*'([^']+)'\)/;

/**
 * Liest ein Zeitfenster aus einem Text. Liefert `undefined`, wenn das Muster nicht passt.
 * Hinweis: Cheerios `.map()` macht zurückgegebene Arrays flach – daher Objekte statt
 * Regex-Treffer zurückgeben.
 */
function matchRange(pattern: RegExp, text: string): TimeRange | undefined {
  const match = pattern.exec(text);
  return match ? parseRange(match[1]!, match[2]!) : undefined;
}

function parseRange(start: string, end: string): TimeRange {
  const from = parseTime(start);
  let to = parseTime(end);
  if (to <= from) to += 24 * 60;
  return { start: from, end: to };
}

function parseDate($: cheerio.CheerioAPI, html: string): IsoDate {
  const source = $("#showcalendar").closest("a").text() || html;
  const match = DATE_PATTERN.exec(source);
  if (!match) throw new UnexpectedFormatError("BookAndPlay: Datum nicht gefunden");
  return `${match[3]}-${match[2]}-${match[1]}`;
}

function parseTabs($: cheerio.CheerioAPI): BookAndPlayTab[] {
  return $(".cardtab-onselect, .cardtab")
    .map((_, element) => {
      const tab = $(element);
      const title = (tab.attr("title") ?? tab.text()).trim();
      if (tab.hasClass("cardtab-onselect")) return { title, selected: true };
      const link = UPDATE_LINK_PATTERN.exec(tab.closest("a").attr("onclick") ?? "");
      return link
        ? { title, selected: false, url: updateLinkUrl(link[1]!, link[2]!) }
        : { title, selected: false };
    })
    .get();
}

/** URL aus dem `onclick` des Links, der das Element `selector` umschließt. */
function ajaxUrlAround($: cheerio.CheerioAPI, selector: string): string | undefined {
  const match = AJAX_UPDATER_PATTERN.exec($(selector).closest("a").attr("onclick") ?? "");
  return match ? absoluteUrl(match[1]!) : undefined;
}

function parseHours(
  $: cheerio.CheerioAPI,
): { opening: TimeRange; slotMinutes: number } | undefined {
  const hours = $(".hour")
    .map((_, element) => matchRange(RANGE_PATTERN, $(element).text().trim()))
    .get();
  if (hours.length === 0) return undefined;
  return {
    opening: {
      start: Math.min(...hours.map((h) => h.start)),
      end: Math.max(...hours.map((h) => h.end)),
    },
    slotMinutes: Math.min(...hours.map((h) => h.end - h.start)),
  };
}

function parseMatrix($: cheerio.CheerioAPI, ignoreCourts: readonly string[]) {
  const rows = $("table.bookingmatrixbig").first().find("> tbody > tr, > tr");
  const headers = rows.eq(0).children("td");
  const columns = rows.eq(1).children("td");
  const courts: Court[] = [];
  const free = new Map<string, TimeRange[]>();
  const prices: SlotPrice[] = [];

  headers.each((index, header) => {
    const name = ($(header).find(".resource-header").attr("title") ?? $(header).text()).trim();
    if (!name || ignoreCourts.includes(name)) return;
    const ranges: TimeRange[] = [];
    columns
      .eq(index)
      .find("[title]")
      .each((_, cell) => {
        const title = $(cell).attr("title") ?? "";
        const range = matchRange(FREE_PATTERN, title);
        if (!range) return;
        ranges.push(range);
        const price = PRICE_PATTERN.exec(title);
        const cents = price ? Number(price[1]) * 100 + Number(price[2]) : 0;
        if (cents > 0) prices.push({ courtId: name, ...range, cents });
      });
    courts.push({ id: name, name });
    free.set(name, ranges);
  });
  return { courts, free, prices };
}

/**
 * Liest eine BookAndPlay-Tagesansicht. Ausgewertet werden ausschließlich freie Zellen
 * (`title="18:00-19:00, frei: 21,00 €"`); belegte Zellen enthalten teils Kürzel von
 * Spielern und werden bewusst ignoriert.
 */
export function parseDayPage(html: string, ignoreCourts: readonly string[] = []): BookAndPlayPage {
  const $ = cheerio.load(html);
  const date = parseDate($, html);
  const { courts, free, prices } = parseMatrix($, ignoreCourts);
  const hours = parseHours($);
  if (!hours && courts.length > 0) {
    throw new UnexpectedFormatError("BookAndPlay: Stundenraster nicht gefunden");
  }
  const nextDayUrl = ajaxUrlAround($, "#arrow_right");
  const calendarUrl = ajaxUrlAround($, "#showcalendar");
  return {
    date,
    tabs: parseTabs($),
    ...(nextDayUrl ? { nextDayUrl } : {}),
    ...(calendarUrl ? { calendarUrl } : {}),
    courts,
    opening: hours?.opening ?? { start: 0, end: 0 },
    slotMinutes: hours?.slotMinutes ?? 60,
    free,
    prices,
  };
}

/** Wandelt eine Seite in den neutralen Tagesplan: Belegt = Öffnungszeit minus frei. */
export function toSchedule(page: BookAndPlayPage): DaySchedule {
  const occupancies: Occupancy[] = page.courts.flatMap((court) =>
    subtractRanges(page.opening, page.free.get(court.id) ?? []).map((range) => ({
      courtId: court.id,
      ...range,
      kind: "booking" as const,
    })),
  );
  return {
    date: page.date,
    courts: page.courts,
    opening: page.opening,
    slotMinutes: page.slotMinutes,
    occupancies,
    ...(page.prices.length > 0 ? { prices: page.prices } : {}),
  };
}
