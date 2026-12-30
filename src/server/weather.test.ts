import { FakeHttpClient, fixture } from "@/testing/fake-http";
import { MemoryCache } from "./cache";
import { openMeteoUrl, parseOpenMeteo, RainForecast } from "./weather";

const point = { lat: 51.4818, lon: 7.2197 };

function createForecast(http: FakeHttpClient, withPoint = true) {
  const logger = { info: vi.fn(), warn: vi.fn() };
  const forecast = new RainForecast({
    http,
    cache: new MemoryCache(),
    logger,
    point: withPoint ? point : undefined,
    timeZone: "Europe/Berlin",
  });
  return { forecast, logger };
}

describe("parseOpenMeteo", () => {
  it("gruppiert die echte Antwort nach Tagen und Stunden", () => {
    const days = parseOpenMeteo(fixture("open-meteo/bochum.json"));
    expect(days.size).toBe(16);
    const first = days.get("2026-12-30")!;
    expect(first).toHaveLength(24);
    expect(first[0]).toMatchObject({ start: 0 });
    expect(first[23]).toMatchObject({ start: 23 * 60 });
    for (const hour of first) {
      expect(hour.probability).toBeGreaterThanOrEqual(0);
      expect(hour.probability).toBeLessThanOrEqual(100);
    }
  });

  it("lässt Stunden ohne Wahrscheinlichkeit weg und setzt fehlende Mengen auf 0", () => {
    const body = JSON.stringify({
      hourly: {
        time: ["2027-01-07T10:00", "2027-01-07T11:00", "2027-01-07T12:00"],
        precipitation_probability: [null, 70, 20],
        precipitation: [0, null, 0.3],
      },
    });
    expect(parseOpenMeteo(body).get("2027-01-07")).toEqual([
      { start: 660, probability: 70, mm: 0 },
      { start: 720, probability: 20, mm: 0.3 },
    ]);
  });

  it("wirft bei unerwartetem Format", () => {
    expect(() => parseOpenMeteo(JSON.stringify({ hourly: { time: "x" } }))).toThrow();
  });
});

describe("RainForecast", () => {
  it("fragt nur mit den Koordinaten der Stadtmitte an und cacht alle Tage", async () => {
    const http = new FakeHttpClient().on((url) =>
      url.host === "api.open-meteo.com" ? { body: fixture("open-meteo/bochum.json") } : undefined,
    );
    const { forecast } = createForecast(http);
    expect(await forecast.forDay("2026-12-31")).toHaveLength(24);
    expect(await forecast.forDay("2027-01-14")).toBeDefined();
    expect(await forecast.forDay("2027-03-01")).toBeUndefined();
    expect(http.calls).toHaveLength(1);
    const url = new URL(http.calls[0]!.url);
    expect([...url.searchParams.keys()].sort()).toEqual([
      "forecast_days",
      "hourly",
      "latitude",
      "longitude",
      "timezone",
    ]);
    expect(url.searchParams.get("latitude")).toBe("51.4818");
  });

  it("liefert bei Fehlern keine Vorhersage und loggt nur die Fehlerart", async () => {
    const http = new FakeHttpClient().on(() => new TypeError("offline"));
    const { forecast, logger } = createForecast(http);
    expect(await forecast.forDay("2026-12-31")).toBeUndefined();
    expect(logger.warn).toHaveBeenCalledWith("Regenvorhersage nicht verfügbar", {
      error: "TypeError",
    });
  });

  it("meldet auch Nicht-Error-Ausnahmen neutral", async () => {
    const http = { get: () => Promise.reject("kaputt") };
    const logger = { info: vi.fn(), warn: vi.fn() };
    const forecast = new RainForecast({
      http,
      cache: new MemoryCache(),
      logger,
      point,
      timeZone: "Europe/Berlin",
    });
    expect(await forecast.forDay("2026-12-31")).toBeUndefined();
    expect(logger.warn).toHaveBeenCalledWith(expect.any(String), { error: "unknown" });
  });

  it("fragt ohne Bezugspunkt gar nicht erst an", async () => {
    const http = new FakeHttpClient();
    const { forecast } = createForecast(http, false);
    expect(await forecast.forDay("2026-12-31")).toBeUndefined();
    expect(http.calls).toHaveLength(0);
  });

  it("baut die URL", () => {
    expect(openMeteoUrl(point, "Europe/Berlin")).toBe(
      "https://api.open-meteo.com/v1/forecast?latitude=51.4818&longitude=7.2197&hourly=precipitation_probability%2Cprecipitation&timezone=Europe%2FBerlin&forecast_days=16",
    );
  });
});
