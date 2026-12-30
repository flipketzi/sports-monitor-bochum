import {
  addDays,
  assertIsoDate,
  diffDays,
  formatGermanDate,
  formatTime,
  isIsoDate,
  isoWeekday,
  parseTime,
  zonedNow,
} from "./time";

describe("isIsoDate / assertIsoDate", () => {
  it.each(["2027-01-07", "2024-02-29", "2026-12-31"])("akzeptiert %s", (value) => {
    expect(isIsoDate(value)).toBe(true);
    expect(assertIsoDate(value)).toBe(value);
  });

  it.each(["2027-1-07", "2027-02-30", "2025-02-29", "2027-13-01", "heute", ""])(
    "lehnt %s ab",
    (value) => {
      expect(isIsoDate(value)).toBe(false);
      expect(() => assertIsoDate(value)).toThrow(RangeError);
    },
  );
});

describe("addDays / diffDays", () => {
  it("rechnet über Monats- und Jahresgrenzen", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
  });

  it("ist unabhängig von der Sommerzeitumstellung", () => {
    expect(addDays("2027-03-27", 1)).toBe("2027-03-28");
    expect(addDays("2027-03-28", 1)).toBe("2027-03-29");
    expect(diffDays("2027-03-27", "2027-03-29")).toBe(2);
  });

  it("liefert negative Differenzen für frühere Daten", () => {
    expect(diffDays("2027-01-07", "2027-01-01")).toBe(-6);
  });
});

describe("isoWeekday", () => {
  it("liefert 1 für Montag und 7 für Sonntag", () => {
    expect(isoWeekday("2027-01-04")).toBe(1);
    expect(isoWeekday("2027-01-07")).toBe(4);
    expect(isoWeekday("2027-01-10")).toBe(7);
  });
});

describe("parseTime / formatTime", () => {
  it.each([
    ["00:00", 0],
    ["07:30", 450],
    ["7:05", 425],
    ["23:59", 1439],
    ["24:00", 1440],
  ])("parst %s zu %i Minuten", (value, minutes) => {
    expect(parseTime(value)).toBe(minutes);
  });

  it.each(["24:30", "25:00", "12:60", "abc", "1200"])("lehnt %s ab", (value) => {
    expect(() => parseTime(value)).toThrow(RangeError);
  });

  it("formatiert Minuten mit führenden Nullen", () => {
    expect(formatTime(0)).toBe("00:00");
    expect(formatTime(18 * 60 + 5)).toBe("18:05");
  });

  it("bricht Zeiten nach Mitternacht auf den Folgetag um", () => {
    expect(formatTime(1440)).toBe("00:00");
    expect(formatTime(1500)).toBe("01:00");
    expect(formatTime(-60)).toBe("23:00");
  });
});

describe("zonedNow", () => {
  it("rechnet UTC in Berliner Winterzeit um", () => {
    expect(zonedNow(new Date("2027-01-07T17:45:00Z"), "Europe/Berlin")).toEqual({
      date: "2027-01-07",
      minutes: 18 * 60 + 45,
    });
  });

  it("berücksichtigt die Sommerzeit und den Datumswechsel", () => {
    expect(zonedNow(new Date("2027-07-01T22:30:00Z"), "Europe/Berlin")).toEqual({
      date: "2027-07-02",
      minutes: 30,
    });
  });
});

describe("formatGermanDate", () => {
  it("formatiert mit Wochentag", () => {
    expect(formatGermanDate("2027-01-07")).toBe("Do., 07.01.2027");
  });
});
