import type { Club } from "@/config/schema";
import { LoginRequiredError } from "@/providers/errors";
import type { AdapterMap, ProviderAdapter } from "@/providers/types";
import { buildClub, buildFacility, buildRegistry, buildSchedule } from "@/testing/builders";
import { FakeHttpClient } from "@/testing/fake-http";
import { AvailabilityService, scheduleTtlMs } from "./availability-service";
import { MemoryCache } from "./cache";

// 07.01.2027, 18:10 Uhr in Berlin (Winterzeit = UTC+1)
const NOW = new Date("2027-01-07T17:10:00Z");

function fakeEbusy(fetchDay: ProviderAdapter<"ebusy">["fetchDay"] = async () => buildSchedule()) {
  const adapter: ProviderAdapter<"ebusy"> = {
    provider: "ebusy",
    fetchDay: vi.fn(fetchDay),
    bookingUrl: (source, date) => `https://${source.host}${source.path}?d=${date}`,
    bookingUrlHasDate: true,
  };
  return adapter;
}

function createService(clubs: Club[], adapters: AdapterMap = { ebusy: fakeEbusy() }) {
  const logger = { info: vi.fn(), warn: vi.fn() };
  const service = new AvailabilityService({
    registry: buildRegistry(clubs),
    adapters,
    http: new FakeHttpClient(),
    cache: new MemoryCache({ now: () => NOW.getTime() }),
    now: () => NOW,
    concurrency: 2,
    logger,
  });
  return { service, logger };
}

describe("AvailabilityService", () => {
  it("kennt den heutigen Tag in der Zeitzone der Stadt", () => {
    const { service } = createService([buildClub()]);
    expect(service.today()).toBe("2027-01-07");
    expect(service.registry.city).toBe("Bochum");
  });

  it("liefert freie Zeiten, Buchungslink und Metadaten pro Facility", async () => {
    const { service } = createService([buildClub()]);
    const day = await service.getDay("2027-01-08");

    expect(day.date).toBe("2027-01-08");
    expect(day.generatedAt).toBe(NOW.toISOString());
    expect(day.clubs[0]!.club).toEqual({ id: "test-club", name: "TC Test", district: "Mitte" });
    expect(day.clubs[0]!.facilities[0]).toEqual({
      facility: {
        id: "halle",
        label: "Halle",
        kind: "indoor",
        guests: { access: "yes" },
        provider: "ebusy",
      },
      status: "ok",
      bookingUrl: "https://test-club.ebusy.de/court-module/1?d=2027-01-08",
      bookingUrlHasDate: true,
      courts: [{ court: { id: "1", name: "Platz 1" }, free: [{ start: 480, end: 1320 }] }],
      slotMinutes: 60,
      fetchedAt: NOW.toISOString(),
    });
  });

  it("blendet heute vergangene Zeiten aus", async () => {
    const { service } = createService([buildClub()]);
    const day = await service.getDay("2027-01-07");
    expect(day.clubs[0]!.facilities[0]!.courts[0]!.free).toEqual([
      { start: 19 * 60, end: 22 * 60 },
    ]);
  });

  it("fragt keine Quelle außerhalb der Saison ab", async () => {
    const adapter = fakeEbusy();
    const club = buildClub({
      facilities: [buildFacility({ kind: "outdoor", season: { from: "04-01", to: "10-31" } })],
    });
    const { service } = createService([club], { ebusy: adapter });
    const facility = (await service.getDay("2027-01-08")).clubs[0]!.facilities[0]!;
    expect(facility.status).toBe("off-season");
    expect(facility.courts).toEqual([]);
    expect(adapter.fetchDay).not.toHaveBeenCalled();
  });

  it("zeigt Quellen ohne Adapter als Link", async () => {
    const club = buildClub({
      website: "https://verein.de",
      facilities: [
        buildFacility({ id: "a", source: { provider: "tennisclubnet", url: "https://bp.de/x" } }),
        buildFacility({ id: "b", source: { provider: "manual" } }),
      ],
    });
    const { service } = createService([club]);
    const [a, b] = (await service.getDay("2027-01-08")).clubs[0]!.facilities;
    expect(a).toMatchObject({
      status: "unsupported",
      bookingUrl: "https://bp.de/x",
      bookingUrlHasDate: false,
    });
    expect(b).toMatchObject({ status: "unsupported", bookingUrl: "https://verein.de" });
  });

  it("isoliert Fehler pro Facility und loggt ohne Inhalte", async () => {
    const clubs = [
      buildClub({ id: "kaputt", facilities: [buildFacility({ id: "x" })] }),
      buildClub({ id: "login", facilities: [buildFacility({ id: "y" })] }),
      buildClub({ id: "gut" }),
    ];
    const adapter = fakeEbusy();
    vi.mocked(adapter.fetchDay)
      .mockRejectedValueOnce(new Error("Struktur geändert"))
      .mockRejectedValueOnce(new LoginRequiredError("https://x"));
    const { service, logger } = createService(clubs, { ebusy: adapter });

    const day = await service.getDay("2027-01-08");
    expect(day.clubs.map((c) => c.facilities[0]!.status)).toEqual([
      "error",
      "login-required",
      "ok",
    ]);
    expect(logger.warn).toHaveBeenCalledWith("Abruf fehlgeschlagen", {
      club: "kaputt",
      facility: "x",
      status: "error",
      error: "Error",
    });
  });

  it("meldet auch Nicht-Error-Werte als Fehler", async () => {
    const adapter = fakeEbusy(() => Promise.reject("string"));
    const { service, logger } = createService([buildClub()], { ebusy: adapter });
    expect((await service.getDay("2027-01-08")).clubs[0]!.facilities[0]!.status).toBe("error");
    expect(logger.warn).toHaveBeenCalledWith(
      "Abruf fehlgeschlagen",
      expect.objectContaining({ error: "unknown" }),
    );
  });

  it("nutzt den Cache: zweite Anfrage ohne erneuten Abruf", async () => {
    const adapter = fakeEbusy();
    const { service } = createService([buildClub()], { ebusy: adapter });
    await service.getDay("2027-01-08");
    await service.getDay("2027-01-08");
    expect(adapter.fetchDay).toHaveBeenCalledTimes(1);
  });

  it("meldet stale, wenn nur ein älterer Stand verfügbar ist", async () => {
    let now = NOW.getTime();
    const adapter = fakeEbusy();
    const service = new AvailabilityService({
      registry: buildRegistry([buildClub()]),
      adapters: { ebusy: adapter },
      http: new FakeHttpClient(),
      cache: new MemoryCache({ now: () => now }),
      now: () => new Date(now),
    });
    await service.getDay("2027-01-10");
    now += 31 * 60 * 1000;
    vi.mocked(adapter.fetchDay).mockRejectedValueOnce(new Error("down"));
    const facility = (await service.getDay("2027-01-10")).clubs[0]!.facilities[0]!;
    expect(facility.status).toBe("stale");
    expect(facility.fetchedAt).toBe(NOW.toISOString());
  });

  it("behält die Reihenfolge von Vereinen und Facilities", async () => {
    const clubs = ["a", "b", "c"].map((id) =>
      buildClub({ id, facilities: [buildFacility({ id: "f1" }), buildFacility({ id: "f2" })] }),
    );
    const { service } = createService(clubs);
    const day = await service.getDay("2027-01-08");
    expect(
      day.clubs.map((c) => `${c.club.id}:${c.facilities.map((f) => f.facility.id).join(",")}`),
    ).toEqual(["a:f1,f2", "b:f1,f2", "c:f1,f2"]);
  });

  it.each(["2027-01-06", "2027-01-22"])(
    "lehnt das Datum %s außerhalb des Zeitraums ab",
    async (date) => {
      const { service } = createService([buildClub()]);
      await expect(service.getDay(date)).rejects.toThrow(RangeError);
    },
  );

  it("funktioniert mit Standard-Uhr und -Logger", async () => {
    const service = new AvailabilityService({
      registry: buildRegistry(),
      adapters: {},
      http: new FakeHttpClient(),
      cache: new MemoryCache(),
    });
    const day = await service.getDay(service.today());
    expect(day.clubs[0]!.facilities[0]!.status).toBe("unsupported");
  });
});

describe("scheduleTtlMs", () => {
  it("ist für heute und morgen kürzer als für spätere Tage", () => {
    expect(scheduleTtlMs("2027-01-07", "2027-01-07")).toBe(10 * 60 * 1000);
    expect(scheduleTtlMs("2027-01-08", "2027-01-07")).toBe(10 * 60 * 1000);
    expect(scheduleTtlMs("2027-01-09", "2027-01-07")).toBe(30 * 60 * 1000);
  });
});
