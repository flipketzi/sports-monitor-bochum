import type { FacilitySource } from "@/config/sources";
import { buildSchedule } from "@/testing/builders";
import { FakeHttpClient } from "@/testing/fake-http";
import { MemoryCache } from "@/server/cache";
import { LoginRequiredError, ProviderError, UnexpectedFormatError } from "./errors";
import { bindAdapter, defaultAdapters, fallbackBookingUrl } from "./registry";
import type { AdapterMap } from "./types";

const ebusySource: FacilitySource = {
  provider: "ebusy",
  host: "tc.ebusy.de",
  path: "/court-module/1",
};

describe("bindAdapter", () => {
  it("bindet eine Quelle an den passenden Adapter", async () => {
    const fetchDay = vi.fn().mockResolvedValue(buildSchedule());
    const adapters: AdapterMap = {
      ebusy: {
        provider: "ebusy",
        fetchDay,
        bookingUrl: (s, d) => `https://${s.host}/${d}`,
        bookingUrlHasDate: true,
      },
    };
    const bound = bindAdapter(adapters, ebusySource)!;
    const ctx = { http: new FakeHttpClient(), cache: new MemoryCache() };

    expect(bound.provider).toBe("ebusy");
    expect(bound.bookingUrl("2027-01-07")).toBe("https://tc.ebusy.de/2027-01-07");
    await bound.fetchDay("2027-01-07", ctx);
    expect(fetchDay).toHaveBeenCalledWith(ebusySource, "2027-01-07", ctx);
  });

  it("liefert undefined für Plattformen ohne Adapter", () => {
    expect(
      bindAdapter(defaultAdapters, { provider: "tennisclubnet", url: "https://b.de" }),
    ).toBeUndefined();
  });

  it("hat eBuSy standardmäßig registriert", () => {
    expect(bindAdapter(defaultAdapters, ebusySource)?.provider).toBe("ebusy");
  });
});

describe("fallbackBookingUrl", () => {
  it("nutzt die URL der Quelle, sonst die Vereinswebsite", () => {
    const website = "https://verein.de";
    expect(
      fallbackBookingUrl({ provider: "tennisclubnet", url: "https://b.de/x" }, { website }),
    ).toBe("https://b.de/x");
    expect(fallbackBookingUrl({ provider: "manual" }, { website })).toBe(website);
    expect(fallbackBookingUrl({ provider: "manual" }, {})).toBeUndefined();
    expect(fallbackBookingUrl(ebusySource, { website })).toBe(website);
  });
});

describe("Provider-Fehler", () => {
  it("tragen Code und Namen", () => {
    const login = new LoginRequiredError("https://x");
    expect(login).toBeInstanceOf(ProviderError);
    expect(login).toMatchObject({ code: "login-required", name: "LoginRequiredError" });
    expect(new UnexpectedFormatError("kaputt")).toMatchObject({
      code: "unexpected-format",
      name: "UnexpectedFormatError",
    });
    expect(new ProviderError("unexpected-format", "x").name).toBe("ProviderError");
  });
});
