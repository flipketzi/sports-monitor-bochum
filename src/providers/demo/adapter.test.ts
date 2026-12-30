import { computeFreeTimes } from "@/domain/slots";
import { FakeHttpClient } from "@/testing/fake-http";
import { MemoryCache } from "@/server/cache";
import { demoAdapters, demoSchedule, hash } from "./adapter";

const ctx = { http: new FakeHttpClient(), cache: new MemoryCache() };

describe("Demo-Adapter", () => {
  it("ist deterministisch und unterscheidet Quellen und Tage", () => {
    expect(hash("abc")).toBe(hash("abc"));
    expect(hash("abc")).not.toBe(hash("abd"));
    expect(demoSchedule("a", "2027-01-07", false)).toEqual(demoSchedule("a", "2027-01-07", false));
    expect(demoSchedule("a", "2027-01-07", false)).not.toEqual(
      demoSchedule("a", "2027-01-08", false),
    );
  });

  it("liefert gültige Pläne mit freien und belegten Stunden, Preise nur auf Wunsch", () => {
    const schedule = demoSchedule("quelle", "2027-01-07", true);
    expect(schedule.courts).toHaveLength(3);
    expect(schedule.occupancies.length).toBeGreaterThan(5);
    expect(computeFreeTimes(schedule).some((court) => court.free.length > 0)).toBe(true);
    expect(schedule.prices!.length + schedule.occupancies.length).toBe(3 * 15);
    expect(new Set(schedule.prices!.map((price) => price.cents))).toEqual(new Set([1900, 2300]));
    expect(demoSchedule("quelle", "2027-01-07", false)).not.toHaveProperty("prices");
  });

  it("macht keine Netzwerkzugriffe und verlinkt nur auf example.invalid", async () => {
    const http = new FakeHttpClient();
    const source = { provider: "bookandplay" as const, clubId: "X" };
    const schedule = await demoAdapters.bookandplay!.fetchDay(source, "2027-01-07", {
      ...ctx,
      http,
    });
    expect(schedule.prices).toBeDefined();
    expect(http.calls).toHaveLength(0);
    expect(
      demoAdapters.ebusy!.bookingUrl({ provider: "ebusy", host: "x", path: "/y" }, "2027-01-07"),
    ).toBe("https://example.invalid/demo/ebusy?date=2027-01-07");
    expect(demoAdapters.activecourt!.bookingUrlHasDate).toBe(true);
  });
});
