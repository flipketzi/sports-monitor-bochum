import { fixture } from "@/testing/fake-http";
import { UnexpectedFormatError } from "../errors";
import { parseLayout } from "./parse-layout";

describe("parseLayout mit echten eBuSy-Seiten", () => {
  it("liest Hallenplätze, Öffnungszeit und 30-Minuten-Raster (TG 49, Alias-Pfad /halle)", () => {
    expect(parseLayout(fixture("ebusy/tg49-halle.html"))).toEqual({
      courts: [
        { id: "5042", name: "Hallenplatz 1" },
        { id: "5044", name: "Hallenplatz 2" },
        { id: "5043", name: "Hallenplatz 3" },
      ],
      opening: { start: 7 * 60, end: 23 * 60 },
      slotMinutes: 30,
    });
  });

  it("interpretiert Tagesende 00:00 als Mitternacht (SV Langendreer, 60-Minuten-Raster)", () => {
    const layout = parseLayout(fixture("ebusy/langendreer-halle.html"));
    expect(layout.opening).toEqual({ start: 8 * 60, end: 24 * 60 });
    expect(layout.slotMinutes).toBe(60);
    expect(layout.courts.map((c) => c.name)).toEqual(["Platz 1", "Platz 2", "Platz 3"]);
  });

  it("liest Lite-Module mit vielen Plätzen (TC Südpark außen)", () => {
    const layout = parseLayout(fixture("ebusy/suedpark-aussen.html"));
    expect(layout.courts).toHaveLength(9);
    expect(layout.opening).toEqual({ start: 8 * 60, end: 23 * 60 });
  });

  it("wirft UnexpectedFormatError für eine Seite ohne Plätze (Login-Seite)", () => {
    expect(() => parseLayout(fixture("ebusy/login-redirect.html"))).toThrow(UnexpectedFormatError);
  });
});

describe("parseLayout mit konstruierten Seiten", () => {
  const page = ({
    courts = `<th class="court" data-id="7" title="Platz 7"><span class="court-name court-name-full"> Center </span><small> Traglufthalle </small></th>`,
    config = `court: { dayBegin: "", dayEnd: "", minorClock: parseInt("0") }, lite: { dayBegin: "07:00", dayEnd: "01:00", minorClock: parseInt("15") }`,
  } = {}) => `<table><tr>${courts}</tr></table><script>var ebusy = { ${config} };</script>`;

  it("nimmt den ersten nicht-leeren Konfigurationswert und Beschreibungen mit", () => {
    expect(parseLayout(page())).toEqual({
      courts: [{ id: "7", name: "Center", description: "Traglufthalle" }],
      opening: { start: 7 * 60, end: 25 * 60 },
      slotMinutes: 15,
    });
  });

  it("fällt beim Namen auf title und dann auf die ID zurück und entfernt Duplikate", () => {
    const courts =
      `<th class="court" data-id="1" title="Platz A"></th>` +
      `<th class="court" data-id="2"></th>` +
      `<th class="court desktop-view-only" data-id="1" title="Platz A"></th>`;
    expect(parseLayout(page({ courts })).courts).toEqual([
      { id: "1", name: "Platz A" },
      { id: "2", name: "2" },
    ]);
  });

  it("ignoriert Plätze ohne ID", () => {
    const courts = `<th class="court" data-id=" "></th><th class="court" data-id="3"></th>`;
    expect(parseLayout(page({ courts })).courts).toEqual([{ id: "3", name: "3" }]);
  });

  it.each([
    ["fehlender Tagesbeginn", `dayEnd: "22:00", minorClock: parseInt("30")`],
    ["fehlendes Raster", `dayBegin: "08:00", dayEnd: "22:00"`],
    ["Raster 0", `dayBegin: "08:00", dayEnd: "22:00", minorClock: parseInt("0")`],
  ])("wirft bei %s", (_, config) => {
    expect(() => parseLayout(page({ config }))).toThrow(/Öffnungszeiten\/Raster/);
  });

  it("wirft bei ungültiger Uhrzeit", () => {
    const config = `dayBegin: "8 Uhr", dayEnd: "22:00", minorClock: parseInt("30")`;
    expect(() => parseLayout(page({ config }))).toThrow(/ungültige Öffnungszeiten/);
  });
});
