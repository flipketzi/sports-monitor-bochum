import * as cheerio from "cheerio";
import { UnexpectedFormatError } from "../errors";
import { absoluteUrl, updateLinkUrl } from "./urls";

/** Monatsansicht des BookAndPlay-Kalenders. */
export interface BookAndPlayCalendar {
  year: number;
  /** 1 = Januar … 12 = Dezember */
  month: number;
  /** Auswählbare Tage des angezeigten Monats → Ajax-URL der Tagesansicht. */
  days: Map<number, string>;
  /** Ajax-URL für den Folgemonat. */
  nextMonthUrl?: string;
}

const MONTHS = [
  "januar",
  "februar",
  "märz",
  "april",
  "mai",
  "juni",
  "juli",
  "august",
  "september",
  "oktober",
  "november",
  "dezember",
];

const DAY_LINK_PATTERN = /Ajax\.Updater\('BAPBookingTemplateNCUpCon',\s*'([^']+)'/;
const UPDATE_LINK_PATTERN = /AUL\.update\('([^']+)',\s*\{\},\s*'([^']+)'\)/;

/**
 * Liest den Kalender (eigenes Fragment oder eingebettet in die Seite nach einem
 * Monatswechsel). Nur Tage mit Link sind wählbar – vergangene Tage und Tage jenseits
 * des Buchungszeitraums haben keinen.
 */
export function parseCalendar(html: string): BookAndPlayCalendar {
  const $ = cheerio.load(html);
  const root = $("#datecalendar").first();
  if (root.length === 0) throw new UnexpectedFormatError("BookAndPlay: Kalender nicht gefunden");

  const heading = root.find("th[colspan]").first().text().replace(/\s+/g, " ").trim().toLowerCase();
  const match = /^(\S+) (\d{4})$/.exec(heading);
  const month = match ? MONTHS.indexOf(match[1]!) + 1 : 0;
  if (!match || month === 0) {
    throw new UnexpectedFormatError(`BookAndPlay: Kalendermonat unlesbar ("${heading}")`);
  }

  const days = new Map<number, string>();
  root.find("td.currentMonth").each((_, cell) => {
    const link = DAY_LINK_PATTERN.exec($(cell).find("a[onclick]").attr("onclick") ?? "");
    const day = Number($(cell).text().trim());
    if (link && Number.isInteger(day)) days.set(day, absoluteUrl(link[1]!));
  });

  const nextLink = UPDATE_LINK_PATTERN.exec(
    root.find('img[src*="arrow-right"]').closest("a").attr("onclick") ?? "",
  );
  return {
    year: Number(match[2]),
    month,
    days,
    ...(nextLink ? { nextMonthUrl: updateLinkUrl(nextLink[1]!, nextLink[2]!) } : {}),
  };
}
