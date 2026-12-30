import type { ProviderAdapter } from "@/providers/types";
import { buildClub, buildFacility, buildRegistry, buildSchedule } from "@/testing/builders";
import { FakeHttpClient } from "@/testing/fake-http";
import { AvailabilityService } from "./availability-service";
import { MemoryCache } from "./cache";
import {
  createAvailabilityService,
  getAvailabilityService,
  parseEnv,
  USER_AGENT,
} from "./container";
import { checkProviders, formatCheckReport } from "./provider-check";

describe("parseEnv", () => {
  it("liefert Standardwerte", () => {
    expect(parseEnv({})).toEqual({
      SPORTS_MONITOR_MIN_REQUEST_INTERVAL_MS: 500,
      SPORTS_MONITOR_REQUEST_TIMEOUT_MS: 8000,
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
      ],
    }),
  ]);

  it("prüft nur Facilities mit Adapter und meldet Fehler einzeln", async () => {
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
      { ebusy: { provider: "ebusy", fetchDay, bookingUrl: () => "" } },
      ctx,
      "2027-01-07",
    );

    expect(results).toEqual([
      { club: "a", facility: "gut", provider: "ebusy", ok: true, courts: 1, occupancies: 1 },
      { club: "a", facility: "kaputt", provider: "ebusy", ok: false, error: "Login erforderlich" },
      { club: "a", facility: "string", provider: "ebusy", ok: false, error: "kein Error" },
    ]);
    expect(formatCheckReport(results)).toBe(
      [
        "OK    a/gut (ebusy): 1 Plätze, 1 Belegungen",
        "FEHLER a/kaputt (ebusy): Login erforderlich",
        "FEHLER a/string (ebusy): kein Error",
        "1/3 Quellen erreichbar",
      ].join("\n"),
    );
  });
});
