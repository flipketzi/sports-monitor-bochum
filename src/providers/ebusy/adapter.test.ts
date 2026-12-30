import { MemoryCache } from "@/server/cache";
import { ebusyRoute, FakeHttpClient, fixture } from "@/testing/fake-http";
import { LoginRequiredError, UnexpectedFormatError } from "../errors";
import { ebusyAdapter, LAYOUT_TTL_MS } from "./adapter";
import { toEbusyDate } from "./dates";
import type { EbusySource } from "./source";
import { isLoginRedirect, moduleUrl, reservationsUrl } from "./urls";

const source: EbusySource = { provider: "ebusy", host: "tg49.ebusy.de", path: "/halle" };
const date = "2027-01-07";

function setup(json = fixture("ebusy/tg49-halle.json")) {
  const http = new FakeHttpClient().on(
    ebusyRoute(source.host, source.path, fixture("ebusy/tg49-halle.html"), json),
  );
  return { http, ctx: { http, cache: new MemoryCache() } };
}

describe("URLs", () => {
  it("formatiert Datum im eBuSy-Format", () => {
    expect(toEbusyDate("2027-01-07")).toBe("01/07/2027");
  });

  it("baut Modul- und Belegungs-URL", () => {
    expect(moduleUrl(source, date)).toBe("https://tg49.ebusy.de/halle?currentDate=01%2F07%2F2027");
    expect(reservationsUrl(source, date)).toBe(
      "https://tg49.ebusy.de/halle?timestamp=&selectedDate=01%2F07%2F2027",
    );
  });

  it("erkennt die Weiterleitung zum Login", () => {
    expect(isLoginRedirect("https://x.ebusy.de/?triggerModal=/login")).toBe(true);
    expect(isLoginRedirect("https://x.ebusy.de/?a=1&triggerModal=%2Flogin")).toBe(true);
    expect(isLoginRedirect("https://x.ebusy.de/court-module/1?currentDate=01/07/2027")).toBe(false);
  });
});

describe("ebusyAdapter.fetchDay", () => {
  it("kombiniert Layout und Belegungen zu einem Tagesplan", async () => {
    const { ctx } = setup();
    const schedule = await ebusyAdapter.fetchDay(source, date, ctx);
    expect(schedule).toMatchObject({
      date,
      opening: { start: 420, end: 1380 },
      slotMinutes: 30,
    });
    expect(schedule.courts).toHaveLength(3);
    expect(schedule.occupancies).toHaveLength(18);
  });

  it("sendet die Belegungsanfrage als XHR", async () => {
    const { http, ctx } = setup();
    await ebusyAdapter.fetchDay(source, date, ctx);
    expect(http.calls[1]?.options.headers).toMatchObject({ "X-Requested-With": "XMLHttpRequest" });
  });

  it("speichert das Layout pro Wochentag zwischen", async () => {
    const { http, ctx } = setup();
    await ebusyAdapter.fetchDay(source, date, ctx);
    await ebusyAdapter.fetchDay(source, date, ctx);
    await ebusyAdapter.fetchDay(source, "2027-01-14", ctx); // gleicher Wochentag
    await ebusyAdapter.fetchDay(source, "2027-01-08", ctx); // anderer Wochentag
    const layoutCalls = http.calls.filter((call) => !call.options.headers);
    expect(layoutCalls).toHaveLength(2);
    expect(LAYOUT_TTL_MS).toBeGreaterThanOrEqual(60 * 60 * 1000);
  });

  it("ignoriert Belegungen auf Plätzen, die nicht im Modul angezeigt werden", async () => {
    const json = JSON.stringify({
      reservations: [{ court: 999, date: "01/07/2027", fromTime: "10:00", toTime: "11:00" }],
    });
    const { ctx } = setup(json);
    expect((await ebusyAdapter.fetchDay(source, date, ctx)).occupancies).toEqual([]);
  });

  it("meldet LoginRequiredError bei Weiterleitung zum Login", async () => {
    const http = new FakeHttpClient().on(() => ({
      url: "https://tg49.ebusy.de/?triggerModal=/login",
      body: fixture("ebusy/login-redirect.html"),
    }));
    await expect(
      ebusyAdapter.fetchDay(source, date, { http, cache: new MemoryCache() }),
    ).rejects.toBeInstanceOf(LoginRequiredError);
  });

  it("meldet LoginRequiredError, wenn nur die Belegungsanfrage umgeleitet wird", async () => {
    const http = new FakeHttpClient().on((_, options) =>
      options.headers
        ? { url: "https://tg49.ebusy.de/?triggerModal=/login", body: "<html>" }
        : { body: fixture("ebusy/tg49-halle.html") },
    );
    await expect(
      ebusyAdapter.fetchDay(source, date, { http, cache: new MemoryCache() }),
    ).rejects.toBeInstanceOf(LoginRequiredError);
  });

  it.each([
    [
      "HTML statt JSON",
      { contentType: "text/html", body: "<html>" },
      /JSON erwartet, erhalten: text\/html/,
    ],
    ["fehlender Content-Type", { contentType: "", body: "{}" }, /erhalten: \?/],
    ["kaputtes JSON", { contentType: "application/json", body: "{kaputt" }, /ungültiges JSON/],
  ])("meldet UnexpectedFormatError bei %s", async (_, response, message) => {
    const http = new FakeHttpClient().on((_, options) =>
      options.headers ? response : { body: fixture("ebusy/tg49-halle.html") },
    );
    const promise = ebusyAdapter.fetchDay(source, date, { http, cache: new MemoryCache() });
    await expect(promise).rejects.toBeInstanceOf(UnexpectedFormatError);
    await expect(promise).rejects.toThrow(message);
  });
});

describe("ebusyAdapter.bookingUrl", () => {
  it("verlinkt die Modulseite mit vorausgewähltem Datum", () => {
    expect(ebusyAdapter.bookingUrl(source, date)).toBe(moduleUrl(source, date));
  });
});
