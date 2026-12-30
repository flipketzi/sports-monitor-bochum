import { fixture } from "@/testing/fake-http";
import { UnexpectedFormatError } from "../errors";
import { parseDayPage, toSchedule } from "./parse-page";
import { absoluteUrl, entryUrl, updateLinkUrl } from "./urls";

const h = (hour: number) => hour * 60;

describe("parseDayPage mit echten Seiten", () => {
  it("liest Datum, Reiter, Plätze, Raster und freie Zeiten (TC RW Stiepel, Halle)", () => {
    const page = parseDayPage(fixture("bookandplay/stiepel-0.html"));
    expect(page.date).toBe("2026-12-30");
    expect(page.tabs).toEqual([
      { title: "Tennishalle", selected: true },
      {
        title: "Außenplätze",
        selected: false,
        url: "https://www.bookandplay.de/cgi-bin/WebObjects/BookAndPlay.woa/ajax/0.0.0.41.7.1.1.43.1.1.5?_u=BAPBookingTemplateNCUpCon",
      },
    ]);
    expect(page.nextDayUrl).toBe(
      "https://www.bookandplay.de/cgi-bin/WebObjects/BookAndPlay.woa/ajax/0.0.0.41.7.1.1.29.1",
    );
    expect(page.calendarUrl).toBe(
      "https://www.bookandplay.de/cgi-bin/WebObjects/BookAndPlay.woa/ajax/0.0.0.41.7.1.1.27",
    );
    expect(page.courts.map((c) => c.name)).toEqual([
      "Hallenplatz A",
      "Hallenplatz B",
      "Wingfield / Platz C",
    ]);
    expect(page.opening).toEqual({ start: h(6), end: h(23) });
    expect(page.slotMinutes).toBe(60);
    expect(page.free.get("Hallenplatz B")).toEqual([
      { start: h(12), end: h(13) },
      { start: h(13), end: h(14) },
      { start: h(22), end: h(23) },
    ]);
  });

  it("liest Ajax-Fragmente für den Folgetag mit neuen Aktions-URLs", () => {
    const page = parseDayPage(fixture("bookandplay/stiepel-1.html"));
    expect(page.date).toBe("2026-12-31");
    expect(page.nextDayUrl).toMatch(/ajax\/2\.0\.0\.41\.7\.1\.1\.29\.1$/);
  });

  it("blendet konfigurierte Nicht-Tennis-Spalten aus (TG Friederika, Bouleplatz)", () => {
    const html = fixture("bookandplay/friederika-0.html");
    expect(parseDayPage(html).courts).toHaveLength(9);
    const page = parseDayPage(html, ["Bouleplatz"]);
    expect(page.courts.map((c) => c.name)).toEqual(
      Array.from({ length: 8 }, (_, i) => `Platz ${i + 1}`),
    );
  });

  it("kommt mit leeren Reitern ohne Plätze zurecht (Außenplätze im Winter)", () => {
    const page = parseDayPage(fixture("bookandplay/allwetter-0.html"));
    expect(page.tabs.map((t) => [t.title, t.selected])).toEqual([
      ["Aussenplätze", true],
      ["Hallenplatz", false],
      ["Allwetterplatz", false],
    ]);
    expect(page.courts).toEqual([]);
    expect(page.opening).toEqual({ start: 0, end: 0 });
  });

  it("liest einen per Reiterwechsel geladenen Platz", () => {
    const page = parseDayPage(fixture("bookandplay/allwetter-1.html"));
    expect(page.tabs.find((t) => t.selected)?.title).toBe("Allwetterplatz");
    expect(page.courts).toEqual([{ id: "Allwetterplatz", name: "Allwetterplatz" }]);
    expect(page.opening).toEqual({ start: h(8), end: h(21) });
  });
});

describe("parseDayPage mit konstruierten Seiten", () => {
  const page = ({
    date = `<a><span>Fr, 08.01.2027</span><img id="showcalendar"></a>`,
    hours = `<div class="hour">22:00 - 23:00</div><div class="hour">23:00 - 00:00</div>`,
    matrix = `<table class="bookingmatrixbig"><tr><td><div class="resource-header" title="Platz 1"></div></td><td>Platz 2</td><td></td></tr>
      <tr><td><div title="23:00-00:00, frei: 20,00 €"></div><div title="Belegt von Max"></div></td><td></td><td></td></tr></table>`,
    extra = "",
  } = {}) => `<html><body>${date}${hours}${matrix}${extra}</body></html>`;

  it("versteht Mitternacht, Platznamen ohne Header-Element und ignoriert leere Spalten", () => {
    const result = parseDayPage(page());
    expect(result.date).toBe("2027-01-08");
    expect(result.opening).toEqual({ start: h(22), end: h(24) });
    expect(result.courts.map((c) => c.name)).toEqual(["Platz 1", "Platz 2"]);
    expect(result.free.get("Platz 1")).toEqual([{ start: h(23), end: h(24) }]);
    expect(result.free.get("Platz 2")).toEqual([]);
    expect(result.nextDayUrl).toBeUndefined();
    expect(result.calendarUrl).toBeUndefined();
    expect(result.tabs).toEqual([]);
  });

  it("findet das Datum auch ohne Kalender-Button", () => {
    expect(parseDayPage(page({ date: "<b>Tagesansicht: </b>Sa, 09.01.2027" })).date).toBe(
      "2027-01-09",
    );
  });

  it("liest Reiter ohne Link und mit Text statt title", () => {
    const extra = `<div class="cardtab-onselect">Halle</div><a onclick="kaputt()"><div class="cardtab" title="Draußen"></div></a>`;
    expect(parseDayPage(page({ extra })).tabs).toEqual([
      { title: "Halle", selected: true },
      { title: "Draußen", selected: false },
    ]);
  });

  it("wirft ohne Datum", () => {
    expect(() => parseDayPage(page({ date: "" }))).toThrow(UnexpectedFormatError);
  });

  it("wirft, wenn Plätze, aber kein Stundenraster vorhanden sind", () => {
    expect(() => parseDayPage(page({ hours: "" }))).toThrow(/Stundenraster/);
  });
});

describe("toSchedule", () => {
  it("leitet Belegungen als Öffnungszeit minus freie Zeiten ab – ohne Inhalte belegter Zellen", () => {
    const schedule = toSchedule(parseDayPage(fixture("bookandplay/stiepel-0.html")));
    const courtB = schedule.occupancies.filter((o) => o.courtId === "Hallenplatz B");
    expect(courtB).toEqual([
      { courtId: "Hallenplatz B", start: h(6), end: h(12), kind: "booking" },
      { courtId: "Hallenplatz B", start: h(14), end: h(22), kind: "booking" },
    ]);
    expect(schedule.occupancies.filter((o) => o.courtId === "Hallenplatz A")).toEqual([
      { courtId: "Hallenplatz A", start: h(6), end: h(23), kind: "booking" },
    ]);
    expect(JSON.stringify(schedule)).not.toMatch(/R2S|RUB|Reinigung|belegt/);
  });

  it("behandelt Plätze ohne Eintrag in der Frei-Liste als komplett belegt", () => {
    const schedule = toSchedule({
      date: "2027-01-08",
      tabs: [],
      courts: [{ id: "x", name: "x" }],
      opening: { start: h(8), end: h(10) },
      slotMinutes: 60,
      free: new Map(),
      prices: [],
    });
    expect(schedule.occupancies).toEqual([
      { courtId: "x", start: h(8), end: h(10), kind: "booking" },
    ]);
    expect(schedule).not.toHaveProperty("prices");
  });
});

describe("Preise", () => {
  it("übernimmt die Preise freier Zellen in den Tagesplan (TC RW Stiepel)", () => {
    const page = parseDayPage(fixture("bookandplay/stiepel-2.html"));
    const counts = new Map<number, number>();
    for (const price of page.prices) counts.set(price.cents, (counts.get(price.cents) ?? 0) + 1);
    expect(Object.fromEntries(counts)).toEqual({ 1900: 4, 2100: 10, 2300: 4, 2900: 2 });
    for (const price of page.prices) {
      expect(page.free.get(price.courtId)).toContainEqual({ start: price.start, end: price.end });
    }
    expect(toSchedule(page).prices).toEqual(page.prices);
  });

  it("verwirft 0,00 € (unklar, für wen der Preis gilt)", () => {
    const page = parseDayPage(fixture("bookandplay/friederika-0.html"), ["Bouleplatz"]);
    expect(page.prices.length).toBeGreaterThan(0);
    expect(page.prices.every((price) => price.cents === 1000)).toBe(true);
  });
});

describe("URLs", () => {
  it("baut Einstiegs-, Ajax- und Reiter-URLs", () => {
    expect(entryUrl({ provider: "bookandplay", clubId: "WTV-3163" })).toBe(
      "https://www.bookandplay.de/cgi-bin/WebObjects/BookAndPlay.woa/wa/platz_buchen?id=WTV-3163",
    );
    expect(absoluteUrl("/x/y")).toBe("https://www.bookandplay.de/x/y");
    expect(updateLinkUrl("A B", "1.2.3")).toBe(
      "https://www.bookandplay.de/cgi-bin/WebObjects/BookAndPlay.woa/ajax/1.2.3?_u=A%20B",
    );
  });
});
