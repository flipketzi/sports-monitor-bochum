import { fixture } from "@/testing/fake-http";
import { ProviderError, UnexpectedFormatError } from "../errors";
import { OutOfBookingRangeError, parseDay } from "./parse-day";

const h = (hours: number) => hours * 60;

/** Minimale Tagesansicht mit einem Platz; `cells` = [Klasse, "HH:MM - HH:MM"]. */
function page(date: string, courts: Record<string, [string, string][]>) {
  const tables = Object.entries(courts)
    .map(
      ([name, cells]) => `<table class="day-reservations-table-area"><tr><th>${name}</th></tr>
        ${cells.map(([cls, time]) => `<tr><td class="${cls}"><div class="period-time-text">${time}</div></td></tr>`).join("")}
      </table>`,
    )
    .join("");
  return `<html><body><form><input type="hidden" name="date" value="${date}"/></form>${tables}</body></html>`;
}

describe("parseDay", () => {
  it("liest Plätze, Raster und Belegungen der Tagesansicht (TC Grün-Weiß, heute)", () => {
    const schedule = parseDay(fixture("activecourt/gw-today.html"), "2026-12-30");
    expect(schedule.courts.map((court) => court.name)).toEqual(["Platz 1", "Platz 2", "Platz 3"]);
    expect(schedule.opening).toEqual({ start: h(8), end: h(23) });
    expect(schedule.slotMinutes).toBe(60);
    // Platz 1: frei 13–15 und 21–23; vergangene (unAvailable) und belegte Stunden zählen als belegt.
    expect(schedule.occupancies.filter((o) => o.courtId === "Platz 1")).toEqual([
      { courtId: "Platz 1", start: h(8), end: h(13), kind: "booking" },
      { courtId: "Platz 1", start: h(15), end: h(21), kind: "booking" },
    ]);
  });

  it("verarbeitet Tagesenden um 24:00 (TC BW Harpen)", () => {
    const schedule = parseDay(fixture("activecourt/harpen-day.html"), "2027-01-13");
    expect(schedule.courts).toHaveLength(3);
    expect(schedule.opening).toEqual({ start: h(8), end: h(24) });
    const busy = schedule.occupancies.reduce((sum, o) => sum + o.end - o.start, 0);
    expect(busy).toBe(h(22)); // 22 belegte Stunden laut Raster
  });

  it("gibt keine Kürzel der Buchenden weiter", () => {
    const schedule = parseDay(fixture("activecourt/gw-today.html"), "2026-12-30");
    expect(JSON.stringify(schedule)).not.toContain("XX");
  });

  it("ignoriert konfigurierte Spalten und Zellen ohne Uhrzeit", () => {
    const html = page("2027-01-02", {
      "Platz 1": [
        ["available", "08:00 - 09:00"],
        ["ordered", "09:00 - 10:00"],
        ["available", ""],
      ],
      Ballmaschine: [["available", "08:00 - 09:00"]],
    });
    const schedule = parseDay(html, "2027-01-02", ["Ballmaschine"]);
    expect(schedule.courts).toEqual([{ id: "Platz 1", name: "Platz 1" }]);
    expect(schedule.occupancies).toEqual([
      { courtId: "Platz 1", start: h(9), end: h(10), kind: "booking" },
    ]);
  });

  it("nimmt das kleinste Zeitfenster als Raster", () => {
    const html = page("2027-01-02", {
      A: [
        ["available", "08:00 - 09:00"],
        ["available", "09:00 - 09:30"],
      ],
    });
    expect(parseDay(html, "2027-01-02").slotMinutes).toBe(30);
  });

  it("meldet Tage außerhalb des Buchungszeitraums", () => {
    const parse = () => parseDay(fixture("activecourt/harpen-out-of-range.html"), "2027-03-30");
    expect(parse).toThrow(OutOfBookingRangeError);
    expect(parse).toThrow("2027-03-30 liegt außerhalb des Buchungszeitraums");
    try {
      parse();
    } catch (error) {
      expect((error as ProviderError).code).toBe("out-of-range");
    }
  });

  it.each([
    [
      "ein anderes Datum",
      page("2027-01-03", { A: [["available", "08:00 - 09:00"]] }),
      "Seite zeigt 2027-01-03 statt 2027-01-02",
    ],
    ["kein Datum", "<html><body></body></html>", "Seite zeigt kein Datum statt 2027-01-02"],
    ["keine Plätze", page("2027-01-02", {}), "keine Plätze gefunden"],
    [
      "Plätze ohne Namen",
      page("2027-01-02", { "": [["available", "08:00 - 09:00"]] }),
      "keine Plätze",
    ],
    ["kein Raster", page("2027-01-02", { A: [["available", "?"]] }), "kein Stundenraster"],
  ])("wirft bei %s einen Formatfehler", (_, html, message) => {
    expect(() => parseDay(html, "2027-01-02")).toThrow(UnexpectedFormatError);
    expect(() => parseDay(html, "2027-01-02")).toThrow(message);
  });
});
