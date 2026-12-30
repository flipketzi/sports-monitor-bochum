import type { ProviderAdapter } from "@/providers/types";
import { buildClub, buildFacility, buildRegistry, buildSchedule } from "@/testing/builders";
import { FakeHttpClient } from "@/testing/fake-http";
import { AvailabilityService } from "./availability-service";
import { MemoryCache } from "./cache";
import {
  createAvailabilityService,
  getAvailabilityService,
  createRainForecast,
  getRainForecast,
  isDemoMode,
  offlineHttpClient,
  parseEnv,
  USER_AGENT,
} from "./container";
import { checkProviders, formatCheckReport } from "./provider-check";

describe("parseEnv", () => {
  it("liefert Standardwerte", () => {
    expect(parseEnv({})).toEqual({
      SPORTS_MONITOR_MIN_REQUEST_INTERVAL_MS: 500,
      SPORTS_MONITOR_REQUEST_TIMEOUT_MS: 8000,
      SPORTS_MONITOR_DEMO: false,
    });
  });

  it("liest Werte aus der Umgebung und validiert sie", () => {
    expect(parseEnv({ SPORTS_MONITOR_MIN_REQUEST_INTERVAL_MS: "1000" })).toMatchObject({
      SPORTS_MONITOR_MIN_REQUEST_INTERVAL_MS: 1000,
    });
    expect(() => parseEnv({ SPORTS_MONITOR_REQUEST_TIMEOUT_MS: "10" })).toThrow();
  });
});

describe("Composition Root", () => {
  it("erstellt einen Service mit dem Bochumer Register", () => {
    const service = createAvailabilityService({});
    expect(service).toBeInstanceOf(AvailabilityService);
    expect(service.registry.city).toBe("Bochum");
  });

  it("liefert prozessweit dieselbe Instanz", () => {
    expect(getAvailabilityService()).toBe(getAvailabilityService());
    expect(getRainForecast()).toBe(getRainForecast());
  });

  it("nutzt im Demo-Modus erfundene Daten und kein Netzwerk", async () => {
    expect(isDemoMode({})).toBe(false);
    expect(isDemoMode({ SPORTS_MONITOR_DEMO: "1" })).toBe(true);
    expect(() => isDemoMode({ SPORTS_MONITOR_DEMO: "ja" })).toThrow();

    const service = createAvailabilityService({ SPORTS_MONITOR_DEMO: "1" });
    const day = await service.getDay(service.today());
    const indoor = day.clubs
      .flatMap((club) => club.facilities)
      .filter((f) => f.facility.kind === "indoor" && f.facility.provider !== "tennisclubnet")
      .filter((f) => f.facility.provider !== "manual");
    expect(indoor.every((facility) => facility.status === "ok")).toBe(true);
    expect(indoor[0]?.bookingUrl).toMatch(/^https:\/\/example\.invalid\//);
    await expect(offlineHttpClient.get("https://example.org/x")).rejects.toThrow(
      "Demo-Modus: kein Netzwerkzugriff (example.org)",
    );
    expect(
      await createRainForecast({ SPORTS_MONITOR_DEMO: "1" }).forDay(service.today()),
    ).toBeUndefined();
  });

  it("nutzt einen als privat erkennbaren User-Agent", () => {
    expect(USER_AGENT).toMatch(/SportsMonitor.*private/);
  });
});

describe("checkProviders", () => {
  const registry = buildRegistry([
    buildClub({
      id: "a",
      facilities: [
        buildFacility({ id: "gut" }),
        buildFacility({ id: "kaputt" }),
        buildFacility({ id: "link", source: { provider: "manual" } }),
        buildFacility({ id: "string" }),
        buildFacility({ id: "winter", kind: "outdoor", season: { from: "04-01", to: "10-31" } }),
      ],
    }),
  ]);

  it("prüft nur Facilities mit Adapter, überspringt Saisonpausen und meldet Fehler einzeln", async () => {
    const fetchDay = vi
      .fn<ProviderAdapter<"ebusy">["fetchDay"]>()
      .mockResolvedValueOnce(
        buildSchedule({ occupancies: [{ courtId: "1", start: 600, end: 660, kind: "booking" }] }),
      )
      .mockRejectedValueOnce(new Error("Login erforderlich"))
      .mockRejectedValueOnce("kein Error");
    const ctx = { http: new FakeHttpClient(), cache: new MemoryCache() };

    const results = await checkProviders(
      registry,
      { ebusy: { provider: "ebusy", fetchDay, bookingUrl: () => "", bookingUrlHasDate: true } },
      ctx,
      "2027-01-07",
    );

    expect(results).toEqual([
      { club: "a", facility: "gut", provider: "ebusy", status: "ok", courts: 1, occupancies: 1 },
      {
        club: "a",
        facility: "kaputt",
        provider: "ebusy",
        status: "error",
        error: "Login erforderlich",
      },
      { club: "a", facility: "string", provider: "ebusy", status: "error", error: "kein Error" },
      { club: "a", facility: "winter", provider: "ebusy", status: "skipped" },
    ]);
    expect(fetchDay).toHaveBeenCalledTimes(3);
    expect(formatCheckReport(results)).toBe(
      [
        "OK     a/gut (ebusy): 1 Plätze, 1 Belegungen",
        "FEHLER a/kaputt (ebusy): Login erforderlich",
        "FEHLER a/string (ebusy): kein Error",
        "SKIP   a/winter (ebusy): außerhalb der Saison",
        "1/3 Quellen erreichbar, 1 übersprungen",
      ].join("\n"),
    );
  });
});
