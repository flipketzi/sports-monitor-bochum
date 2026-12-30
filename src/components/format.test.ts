import {
  dateOptions,
  formatClock,
  formatDuration,
  formatRange,
  formatSeason,
  GUEST_LABELS,
  relativeDayLabel,
  shortDayLabel,
  statusMessage,
} from "./format";

describe("Formatierung", () => {
  it("formatiert Zeitfenster und Dauern", () => {
    expect(formatRange({ start: 18 * 60, end: 20 * 60 + 30 })).toBe("18:00–20:30");
    expect(formatRange({ start: 23 * 60, end: 24 * 60 })).toBe("23:00–00:00");
    expect(formatDuration(30)).toBe("30 min");
    expect(formatDuration(60)).toBe("1 h");
    expect(formatDuration(90)).toBe("1,5 h");
  });

  it("zeigt Uhrzeiten in der Zeitzone der Stadt", () => {
    expect(formatClock("2027-01-07T17:05:00.000Z", "Europe/Berlin")).toBe("18:05");
  });

  it("beschriftet Tage relativ zu heute", () => {
    expect(relativeDayLabel("2027-01-07", "2027-01-07")).toBe("Heute");
    expect(relativeDayLabel("2027-01-08", "2027-01-07")).toBe("Morgen");
    expect(relativeDayLabel("2027-01-09", "2027-01-07")).toBe("Sa., 09.01.2027");
  });

  it("kürzt Tage für Tabellen", () => {
    expect(shortDayLabel("2027-01-07", "2027-01-07")).toBe("Heute");
    expect(shortDayLabel("2027-01-08", "2027-01-07")).toBe("Morgen");
    expect(shortDayLabel("2027-01-09", "2027-01-07")).toBe("Sa. 09.01.");
  });

  it("schreibt Saisonzeiträume als Tag.Monat", () => {
    expect(formatSeason({ from: "04-01", to: "10-31" })).toBe("01.04.–31.10.");
  });

  it("bietet heute bis +N Tage zur Auswahl", () => {
    const options = dateOptions("2027-01-07", 14);
    expect(options).toHaveLength(15);
    expect(options[0]).toEqual({ value: "2027-01-07", label: "Heute" });
    expect(options.at(-1)?.value).toBe("2027-01-21");
  });
});

describe("statusMessage", () => {
  it("meldet nichts, wenn freie Zeiten da sind", () => {
    expect(statusMessage("ok", true)).toBeUndefined();
  });

  it.each([
    ["ok", /Keine freien Zeiten/],
    ["stale", /letzte bekannte Stand/],
    ["error", /nicht geladen/],
    ["login-required", /Login/],
    ["off-season", /Saison/],
    ["unsupported", /direkt beim Verein/],
  ] as const)("erklärt den Status %s", (status, text) => {
    expect(statusMessage(status, false)).toMatch(text);
  });

  it("hat für jede Gastregel einen Text", () => {
    expect(Object.keys(GUEST_LABELS).sort()).toEqual(["no", "unknown", "with-member", "yes"]);
  });
});
