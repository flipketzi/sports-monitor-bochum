import { clampDate, defaultQuery, parseQuery, queryHref, toSearchParams } from "./query";

const today = "2027-01-07";

describe("parseQuery", () => {
  it("liefert Standardwerte ohne Parameter", () => {
    expect(parseQuery({}, today)).toEqual(defaultQuery(today));
    expect(defaultQuery(today)).toMatchObject({ guests: "only", kind: "all", minDuration: 60 });
  });

  it("liest alle Parameter aus URLSearchParams", () => {
    const params = new URLSearchParams(
      "date=2027-01-09&from=18&to=21&kind=outdoor&guests=all&min=90&fav=only&sort=distance",
    );
    expect(parseQuery(params, today)).toEqual({
      date: "2027-01-09",
      fromHour: 18,
      toHour: 21,
      kind: "outdoor",
      guests: "all",
      minDuration: 90,
      favorites: "only",
      sort: "distance",
    });
  });

  it("nimmt bei Mehrfachwerten den ersten (Next.js searchParams)", () => {
    expect(parseQuery({ kind: ["indoor", "outdoor"] }, today).kind).toBe("indoor");
  });

  it("fällt bei ungültigen Werten still auf Standards zurück", () => {
    const query = parseQuery(
      {
        date: "gestern",
        from: "x",
        to: "99",
        kind: "beach",
        guests: "maybe",
        min: "45",
        fav: "ja",
        sort: "name",
      },
      today,
    );
    expect(query).toEqual(defaultQuery(today));
  });

  it("setzt ein unmögliches Zeitfenster zurück", () => {
    expect(parseQuery({ from: "20", to: "18" }, today)).toMatchObject({ fromHour: 6, toHour: 24 });
  });

  it("begrenzt das Datum auf den erlaubten Zeitraum", () => {
    expect(parseQuery({ date: "2027-01-01" }, today).date).toBe(today);
    expect(parseQuery({ date: "2027-03-01" }, today).date).toBe("2027-01-21");
  });
});

describe("clampDate", () => {
  it("lässt Daten im Bereich unverändert", () => {
    expect(clampDate("2027-01-21", today)).toBe("2027-01-21");
  });
});

describe("toSearchParams / queryHref", () => {
  it("serialisiert nur Abweichungen vom Standard", () => {
    expect(queryHref(defaultQuery(today), today)).toBe("/");
    const query = { ...defaultQuery(today), date: "2027-01-08", fromHour: 18, toHour: 21 };
    expect(queryHref(query, today)).toBe("/?date=2027-01-08&from=18&to=21");
    expect(queryHref(query, today, "/woche")).toBe("/woche?date=2027-01-08&from=18&to=21");
    expect(queryHref(defaultQuery(today), today, "/woche")).toBe("/woche");
  });

  it("ist die Umkehrung von parseQuery", () => {
    const query = {
      date: "2027-01-10",
      fromHour: 7,
      toHour: 12,
      kind: "indoor" as const,
      guests: "all" as const,
      minDuration: 120,
      favorites: "only" as const,
      sort: "distance" as const,
    };
    expect(parseQuery(toSearchParams(query, today), today)).toEqual(query);
  });
});
