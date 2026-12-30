import { MemoryCache } from "@/server/cache";
import { FakeHttpClient, fixture } from "@/testing/fake-http";
import { activeCourtAdapter } from "./adapter";
import type { ActiveCourtSource } from "./source";

const harpen: ActiveCourtSource = {
  provider: "activecourt",
  origin: "https://tennishalle-harpen.de",
  typeId: 1,
};

describe("activeCourtAdapter", () => {
  it("lädt einen Tag mit genau einer Anfrage über den Datumsparameter", async () => {
    const http = new FakeHttpClient().on((url) =>
      url.searchParams.get("date") === "2027-01-13"
        ? { body: fixture("activecourt/harpen-day.html") }
        : undefined,
    );
    const schedule = await activeCourtAdapter.fetchDay(harpen, "2027-01-13", {
      http,
      cache: new MemoryCache(),
    });
    expect(schedule.date).toBe("2027-01-13");
    expect(schedule.courts).toHaveLength(3);
    expect(http.calls).toHaveLength(1);
    expect(http.calls[0]?.url).toBe(
      "https://tennishalle-harpen.de/reservations.php?type_id=1&page=1&date=2027-01-13",
    );
  });

  it("reicht ignorierte Spalten an den Parser weiter", async () => {
    const http = new FakeHttpClient().on(() => ({ body: fixture("activecourt/harpen-day.html") }));
    const schedule = await activeCourtAdapter.fetchDay(
      { ...harpen, ignoreCourts: ["Platz 3"] },
      "2027-01-13",
      { http, cache: new MemoryCache() },
    );
    expect(schedule.courts.map((court) => court.name)).toEqual(["Platz 1", "Platz 2"]);
  });

  it("verlinkt direkt auf den gewählten Tag und Typ", () => {
    expect(activeCourtAdapter.bookingUrl({ ...harpen, typeId: 2 }, "2027-01-08")).toBe(
      "https://tennishalle-harpen.de/reservations.php?type_id=2&page=1&date=2027-01-08",
    );
  });
});
