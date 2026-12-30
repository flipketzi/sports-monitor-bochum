import { fixture } from "@/testing/fake-http";
import { UnexpectedFormatError } from "../errors";
import { parseCalendar } from "./parse-calendar";

const AJAX = "https://www.bookandplay.de/cgi-bin/WebObjects/BookAndPlay.woa/ajax/";

describe("parseCalendar", () => {
  it("liest Monat, wählbare Tage und den Folgemonat aus dem Kalender-Fragment", () => {
    const calendar = parseCalendar(fixture("bookandplay/stiepel-jump-1-calendar.html"));
    expect([calendar.year, calendar.month]).toEqual([2026, 12]);
    // Vergangene Tage haben keinen Link; Tage des Vormonats (notCurrentMonth) zählen nicht.
    expect([...calendar.days.keys()]).toEqual([30, 31]);
    expect(calendar.days.get(30)).toMatch(/^https:\/\/www\.bookandplay\.de\/.+\/ajax\/2\.0\.0\./);
    expect(calendar.nextMonthUrl).toBe(
      `${AJAX}2.0.0.41.7.1.1.39.1.1.9?_u=BAPBookingTemplateNCUpCon`,
    );
  });

  it("findet den Kalender auch eingebettet in die ganze Seite", () => {
    const calendar = parseCalendar(fixture("bookandplay/stiepel-jump-2-next-month.html"));
    expect([calendar.year, calendar.month]).toEqual([2027, 1]);
    expect(calendar.days.size).toBe(31);
    expect(calendar.days.get(8)).toBe(`${AJAX}3.0.0.41.7.1.1.39.1.1.11.1.1.4.7.1.1`);
  });

  it("lässt den Folgemonat weg, wenn es keinen Pfeil gibt", () => {
    const calendar = parseCalendar(
      `<div id="datecalendar"><table><tr><th colspan=5>März 2027</th></tr></table></div>`,
    );
    expect(calendar.month).toBe(3);
    expect(calendar).not.toHaveProperty("nextMonthUrl");
  });

  it("ignoriert Zellen ohne Tageszahl", () => {
    const calendar = parseCalendar(`<div id="datecalendar"><table>
      <tr><th colspan=5>Mai 2027</th></tr>
      <tr><td class="currentMonth"><a onclick="new Ajax.Updater('BAPBookingTemplateNCUpCon', '/x')">?</a></td></tr>
    </table></div>`);
    expect(calendar.days.size).toBe(0);
  });

  it.each([
    ["ohne Kalender", "<div></div>", "Kalender nicht gefunden"],
    [
      "mit unbekanntem Monat",
      `<div id="datecalendar"><table><tr><th colspan=5>Brumaire 2027</th></tr></table></div>`,
      'Kalendermonat unlesbar ("brumaire 2027")',
    ],
    [
      "ohne Jahr",
      `<div id="datecalendar"><table><tr><th colspan=5>Mai</th></tr></table></div>`,
      "Kalendermonat unlesbar",
    ],
  ])("wirft %s einen Formatfehler", (_, html, message) => {
    expect(() => parseCalendar(html)).toThrow(UnexpectedFormatError);
    expect(() => parseCalendar(html)).toThrow(message);
  });
});
