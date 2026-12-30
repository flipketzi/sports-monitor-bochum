import * as cheerio from "cheerio";
import type { Court, TimeRange } from "@/domain/model";
import { parseTime } from "@/domain/time";
import { UnexpectedFormatError } from "../errors";

/** Statische Struktur eines eBuSy-Moduls: Plätze, Öffnungszeit, Raster. */
export interface EbusyLayout {
  courts: Court[];
  opening: TimeRange;
  slotMinutes: number;
}

/**
 * Erster brauchbarer Treffer der Regex-Gruppe im Seitenskript. Die Seite enthält mehrere
 * Konfigurationsblöcke (court/lite/booking); nicht genutzte sind leer bzw. "0".
 */
function firstScriptValue(
  html: string,
  pattern: RegExp,
  isUsable: (value: string) => boolean = (value) => value.length > 0,
): string | undefined {
  for (const match of html.matchAll(pattern)) {
    const value = match[1]?.trim() ?? "";
    if (isUsable(value)) return value;
  }
  return undefined;
}

function parseCourts($: cheerio.CheerioAPI): Court[] {
  const courts = new Map<string, Court>();
  $("th.court[data-id]").each((_, element) => {
    const th = $(element);
    const id = th.attr("data-id")?.trim();
    if (!id || courts.has(id)) return;
    const name =
      th.find(".court-name-full").first().text().trim() || th.attr("title")?.trim() || id;
    const description = th.find("small").first().text().trim();
    courts.set(id, description ? { id, name, description } : { id, name });
  });
  return [...courts.values()];
}

/**
 * Liest die Modulseite. Die Plätze stehen als `<th class="court" data-id>` im HTML,
 * Öffnungszeit und Raster in der eingebetteten Konfiguration (`dayBegin`, `dayEnd`,
 * `minorClock`).
 */
export function parseLayout(html: string): EbusyLayout {
  const courts = parseCourts(cheerio.load(html));
  if (courts.length === 0) throw new UnexpectedFormatError("eBuSy: keine Plätze gefunden");

  const dayBegin = firstScriptValue(html, /dayBegin:\s*"([^"]*)"/g);
  const dayEnd = firstScriptValue(html, /dayEnd:\s*"([^"]*)"/g);
  const minorClock = Number(
    firstScriptValue(html, /minorClock:\s*parseInt\("(\d*)"\)/g, (value) => Number(value) > 0),
  );
  if (!dayBegin || !dayEnd || !minorClock) {
    throw new UnexpectedFormatError("eBuSy: Öffnungszeiten/Raster nicht gefunden");
  }

  try {
    const start = parseTime(dayBegin);
    let end = parseTime(dayEnd);
    // "00:00" oder "01:00" als Tagesende bedeutet: bis nach Mitternacht.
    if (end <= start) end += 24 * 60;
    return { courts, opening: { start, end }, slotMinutes: minorClock };
  } catch (error) {
    throw new UnexpectedFormatError("eBuSy: ungültige Öffnungszeiten", { cause: error });
  }
}
