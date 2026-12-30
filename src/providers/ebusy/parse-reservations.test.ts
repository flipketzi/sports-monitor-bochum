import { fixture } from "@/testing/fake-http";
import { UnexpectedFormatError } from "../errors";
import { parseReservations } from "./parse-reservations";

const reservation = (overrides: object = {}) => ({
  court: 1,
  date: "01/07/2027",
  fromTime: "18:00",
  toTime: "20:00",
  text: "Max Mustermann",
  ...overrides,
});

describe("parseReservations mit echten Antworten", () => {
  it("liest alle Belegungen des Tages (TG 49 Halle)", () => {
    const occupancies = parseReservations(
      JSON.parse(fixture("ebusy/tg49-halle.json")),
      "2027-01-07",
    );
    expect(occupancies).toHaveLength(18);
    expect(occupancies[0]).toEqual({
      courtId: "5044",
      start: 18 * 60,
      end: 20 * 60,
      kind: "booking",
    });
  });

  it("verwirft mitgelieferte Belegungen des Folgetags (SV Langendreer)", () => {
    const json = JSON.parse(fixture("ebusy/langendreer-halle.json"));
    expect(json.reservations).toHaveLength(22);
    expect(parseReservations(json, "2027-01-07")).toHaveLength(9);
  });

  it("erkennt Sperrungen (TC Südpark außen, Traglufthalle)", () => {
    const occupancies = parseReservations(
      JSON.parse(fixture("ebusy/suedpark-aussen.json")),
      "2027-01-07",
    );
    expect(occupancies.every((o) => o.kind === "blocking")).toBe(true);
  });

  it("gibt keine personenbezogenen Daten weiter", () => {
    const raw = fixture("ebusy/tg49-halle.json");
    expect(raw).toContain("Max Mustermann");
    const serialized = JSON.stringify(parseReservations(JSON.parse(raw), "2027-01-07"));
    expect(serialized).not.toMatch(/Mustermann|Musterfrau|belegt|text/i);
  });
});

describe("parseReservations Sonderfälle", () => {
  it("rechnet Belegungen über Mitternacht in den Folgetag", () => {
    const json = { reservations: [reservation({ fromTime: "23:00", toTime: "00:00" })] };
    expect(parseReservations(json, "2027-01-07")).toEqual([
      { courtId: "1", start: 23 * 60, end: 24 * 60, kind: "booking" },
    ]);
  });

  it("überträgt Belegungen auf verbundene Plätze", () => {
    const json = {
      reservations: [
        reservation({ court: 1, blocksRelatedCourts: true }),
        reservation({ court: 2, blocksRelatedCourts: false }),
      ],
      courtRelations: [
        { court: 1, relatedCourts: [3, 4] },
        { court: 2, relatedCourts: [5] },
      ],
    };
    expect(parseReservations(json, "2027-01-07").map((o) => o.courtId)).toEqual([
      "1",
      "3",
      "4",
      "2",
    ]);
  });

  it("akzeptiert fehlende bzw. null-Werte bei optionalen Feldern", () => {
    const json = { reservations: [reservation({ blocking: null })], courtRelations: null };
    expect(parseReservations(json, "2027-01-07")).toHaveLength(1);
  });

  it.each([
    ["kein Objekt", "Fehler"],
    ["fehlende Liste", { foo: [] }],
    ["Platz-ID kein Integer", { reservations: [reservation({ court: "A" })] }],
  ])("wirft UnexpectedFormatError bei %s", (_, json) => {
    expect(() => parseReservations(json, "2027-01-07")).toThrow(UnexpectedFormatError);
  });
});
