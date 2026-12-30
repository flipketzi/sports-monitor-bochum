import { MemoryCache } from "@/server/cache";
import { FakeHttpClient, fixture } from "@/testing/fake-http";
import { UnexpectedFormatError } from "../errors";
import { bookAndPlayAdapter, dayCacheKey, MAX_DAY_STEPS, MAX_MONTH_STEPS } from "./adapter";
import type { BookAndPlaySource } from "./source";

const stiepel: BookAndPlaySource = {
  provider: "bookandplay",
  clubId: "WTV-3163",
  tab: "Tennishalle",
};
const freigrafendamm: BookAndPlaySource = {
  provider: "bookandplay",
  clubId: "WTV-4010601",
  tab: "Allwetterplatz",
};

/** Simuliert die Stiepel-Sitzung: Einstieg (30.12.) → 31.12. → 01.01. */
function stiepelServer() {
  return new FakeHttpClient().on((url) => {
    if (url.pathname.endsWith("/wa/platz_buchen")) {
      return {
        body: fixture("bookandplay/stiepel-0.html"),
        setCookies: ["wosid=abc123; Path=/", "woinst=11; Path=/"],
      };
    }
    if (url.pathname.endsWith("/ajax/0.0.0.41.7.1.1.29.1")) {
      return { body: fixture("bookandplay/stiepel-1.html") };
    }
    if (url.pathname.endsWith("/ajax/2.0.0.41.7.1.1.29.1")) {
      return { body: fixture("bookandplay/stiepel-2.html") };
    }
    return undefined;
  });
}

const AJAX = "/cgi-bin/WebObjects/BookAndPlay.woa/ajax/";

/**
 * Simuliert den Kalendersprung in der Stiepel-Sitzung: Einstieg (30.12.) → Kalender
 * Dezember → Januar → Klick auf den 08.01.2027. `overrides` ersetzt einzelne Antworten.
 */
function stiepelJumpServer(overrides: Record<string, string> = {}) {
  const routes: Record<string, string> = {
    "/wa/platz_buchen": fixture("bookandplay/stiepel-jump-0.html"),
    [`${AJAX}0.0.0.41.7.1.1.27`]: fixture("bookandplay/stiepel-jump-1-calendar.html"),
    [`${AJAX}2.0.0.41.7.1.1.39.1.1.9`]: fixture("bookandplay/stiepel-jump-2-next-month.html"),
    [`${AJAX}3.0.0.41.7.1.1.39.1.1.11.1.1.4.7.1.1`]: fixture("bookandplay/stiepel-jump-3-day.html"),
    ...overrides,
  };
  return new FakeHttpClient().on((url) => {
    const match = Object.entries(routes).find(([path]) => url.pathname.endsWith(path));
    return match ? { body: match[1], setCookies: ["wosid=jump; Path=/"] } : undefined;
  });
}

const ctxFor = (http: FakeHttpClient) => ({ http, cache: new MemoryCache() });

describe("bookAndPlayAdapter.fetchDay", () => {
  it("liefert den heutigen Tag mit einer einzigen Anfrage", async () => {
    const http = stiepelServer();
    const schedule = await bookAndPlayAdapter.fetchDay(stiepel, "2026-12-30", ctxFor(http));
    expect(schedule.date).toBe("2026-12-30");
    expect(schedule.courts).toHaveLength(3);
    expect(http.calls).toHaveLength(1);
    expect(http.calls[0]?.options).toEqual({});
  });

  it("klickt sich mit Sitzungs-Cookie zum Zieltag durch", async () => {
    const http = stiepelServer();
    const schedule = await bookAndPlayAdapter.fetchDay(stiepel, "2027-01-01", ctxFor(http));
    expect(schedule.date).toBe("2027-01-01");
    expect(http.calls).toHaveLength(3);
    expect(http.calls[1]?.options.headers).toEqual({ Cookie: "wosid=abc123; woinst=11" });
    expect(http.calls[2]?.options.headers).toEqual({ Cookie: "wosid=abc123; woinst=11" });
  });

  it("speichert Zwischentage, sodass sie keine neue Sitzung brauchen", async () => {
    const http = stiepelServer();
    const ctx = ctxFor(http);
    await bookAndPlayAdapter.fetchDay(stiepel, "2027-01-01", ctx);
    const before = http.calls.length;

    const today = await bookAndPlayAdapter.fetchDay(stiepel, "2026-12-30", ctx);
    const tomorrow = await bookAndPlayAdapter.fetchDay(stiepel, "2026-12-31", ctx);
    expect([today.date, tomorrow.date]).toEqual(["2026-12-30", "2026-12-31"]);
    expect(http.calls.length).toBe(before);
  });

  it("wechselt vor dem Abruf auf den konfigurierten Reiter", async () => {
    const http = new FakeHttpClient().on((url) =>
      url.pathname.endsWith("/wa/platz_buchen")
        ? { body: fixture("bookandplay/allwetter-0.html") }
        : url.pathname.endsWith("/ajax/0.0.0.41.7.1.1.43.1.2.5")
          ? { body: fixture("bookandplay/allwetter-1.html") }
          : undefined,
    );
    const schedule = await bookAndPlayAdapter.fetchDay(freigrafendamm, "2026-12-30", ctxFor(http));
    expect(schedule.courts).toEqual([{ id: "Allwetterplatz", name: "Allwetterplatz" }]);
    expect(http.calls[1]?.url).toContain("_u=BAPBookingTemplateNCUpCon");
  });

  it("nutzt ohne Reiter-Angabe den vorausgewählten Reiter", async () => {
    const http = stiepelServer();
    const withoutTab: BookAndPlaySource = { provider: "bookandplay", clubId: stiepel.clubId };
    const schedule = await bookAndPlayAdapter.fetchDay(withoutTab, "2026-12-30", ctxFor(http));
    expect(schedule.courts).toHaveLength(3);
  });

  it("meldet einen fehlenden Reiter mit den vorhandenen Namen", async () => {
    const source = { ...stiepel, tab: "Padel" };
    await expect(
      bookAndPlayAdapter.fetchDay(source, "2026-12-30", ctxFor(stiepelServer())),
    ).rejects.toThrow('Reiter "Padel" fehlt (vorhanden: Tennishalle, Außenplätze)');
  });

  it("meldet 'keine' Reiter, wenn die Seite gar keine hat", async () => {
    const http = new FakeHttpClient().on(() => ({
      body: `<a>Mi, 30.12.2026<img id="showcalendar"></a>`,
    }));
    await expect(bookAndPlayAdapter.fetchDay(stiepel, "2026-12-30", ctxFor(http))).rejects.toThrow(
      "(vorhanden: keine)",
    );
  });

  it("meldet einen nicht wählbaren Reiter", async () => {
    const html = `<a>Mi, 30.12.2026<img id="showcalendar"></a><div class="cardtab-onselect" title="A"></div><div class="cardtab" title="B"></div>`;
    const http = new FakeHttpClient().on(() => ({ body: html }));
    await expect(
      bookAndPlayAdapter.fetchDay({ ...stiepel, tab: "B" }, "2026-12-30", ctxFor(http)),
    ).rejects.toThrow('Reiter "B" nicht wählbar');
  });

  it("meldet, wenn der Reiterwechsel nicht greift", async () => {
    const http = new FakeHttpClient().on(() => ({ body: fixture("bookandplay/allwetter-0.html") }));
    await expect(
      bookAndPlayAdapter.fetchDay(freigrafendamm, "2026-12-30", ctxFor(http)),
    ).rejects.toThrow("Wechsel auf Reiter");
  });

  it("lehnt Tage vor dem ersten angezeigten Tag ab", async () => {
    await expect(
      bookAndPlayAdapter.fetchDay(stiepel, "2026-12-29", ctxFor(stiepelServer())),
    ).rejects.toThrow(/liegt vor dem ersten Tag 2026-12-30/);
  });

  it("bricht ab, wenn kein Folgetag mehr angeboten wird", async () => {
    const http = new FakeHttpClient().on(() => ({
      body: `<a>Mi, 30.12.2026<img id="showcalendar"></a>`,
    }));
    const promise = bookAndPlayAdapter.fetchDay(
      { ...stiepel, tab: undefined },
      "2027-01-05",
      ctxFor(http),
    );
    await expect(promise).rejects.toBeInstanceOf(UnexpectedFormatError);
    await expect(promise).rejects.toThrow("2027-01-05 ist nicht erreichbar");
  });

  it("springt weiter entfernte Tage über den Kalender an", async () => {
    const http = stiepelJumpServer();
    const schedule = await bookAndPlayAdapter.fetchDay(stiepel, "2027-01-08", ctxFor(http));
    expect(schedule.date).toBe("2027-01-08");
    expect(schedule.courts).toHaveLength(3);
    // Einstieg, Kalender, Folgemonat, Tag – unabhängig vom Abstand.
    expect(http.calls).toHaveLength(4);
    expect(http.calls[1]?.options.headers).toEqual({ Cookie: "wosid=jump" });
    expect(http.calls[2]?.url).toContain("_u=BAPBookingTemplateNCUpCon");
  });

  it("braucht ohne Reiter-Angabe keinen Reiterwechsel nach dem Sprung", async () => {
    const http = stiepelJumpServer();
    const withoutTab: BookAndPlaySource = { provider: "bookandplay", clubId: stiepel.clubId };
    const schedule = await bookAndPlayAdapter.fetchDay(withoutTab, "2027-01-08", ctxFor(http));
    expect(schedule.date).toBe("2027-01-08");
  });

  it("wählt den Tag direkt, wenn der Kalender schon den Zielmonat zeigt", async () => {
    const calendar = `<div id="datecalendar"><table><tr><th colspan=5>Januar&nbsp;2027</th></tr>
      <tr><td class="currentMonth"><a onclick="new Ajax.Updater('BAPBookingTemplateNCUpCon', '${AJAX}9.9')">8</a></td></tr></table></div>`;
    const http = stiepelJumpServer({
      [`${AJAX}0.0.0.41.7.1.1.27`]: calendar,
      [`${AJAX}9.9`]: fixture("bookandplay/stiepel-jump-3-day.html"),
    });
    const schedule = await bookAndPlayAdapter.fetchDay(stiepel, "2027-01-08", ctxFor(http));
    expect(schedule.date).toBe("2027-01-08");
    expect(http.calls).toHaveLength(3);
  });

  it("meldet einen Kalendermonat, der nicht erreicht wird", async () => {
    // Der „Folgemonat“ liefert immer wieder den Dezember.
    const http = stiepelJumpServer({
      [`${AJAX}2.0.0.41.7.1.1.39.1.1.9`]: fixture("bookandplay/stiepel-jump-1-calendar.html"),
    });
    await expect(bookAndPlayAdapter.fetchDay(stiepel, "2027-01-08", ctxFor(http))).rejects.toThrow(
      "Kalendermonat für 2027-01-08 nicht erreichbar",
    );
    expect(http.calls).toHaveLength(2 + MAX_MONTH_STEPS);
  });

  it("meldet einen Kalender ohne Folgemonat", async () => {
    const http = stiepelJumpServer({
      [`${AJAX}0.0.0.41.7.1.1.27`]: `<div id="datecalendar"><table><tr><th colspan=5>Dezember 2026</th></tr></table></div>`,
    });
    await expect(bookAndPlayAdapter.fetchDay(stiepel, "2027-01-08", ctxFor(http))).rejects.toThrow(
      "nicht erreichbar",
    );
  });

  it("meldet einen nicht wählbaren Kalendertag", async () => {
    const http = stiepelJumpServer({
      [`${AJAX}2.0.0.41.7.1.1.39.1.1.9`]: `<div id="datecalendar"><table><tr><th colspan=5>Januar 2027</th></tr><tr><td class="currentMonth">8</td></tr></table></div>`,
    });
    await expect(bookAndPlayAdapter.fetchDay(stiepel, "2027-01-08", ctxFor(http))).rejects.toThrow(
      "2027-01-08 ist im Kalender nicht wählbar",
    );
  });

  it("meldet, wenn der Kalender über den Zielmonat hinausspringt", async () => {
    const http = stiepelJumpServer({
      [`${AJAX}0.0.0.41.7.1.1.27`]: `<div id="datecalendar"><table><tr><th colspan=5>Februar 2027</th></tr></table></div>`,
    });
    await expect(bookAndPlayAdapter.fetchDay(stiepel, "2027-01-08", ctxFor(http))).rejects.toThrow(
      "im Kalender nicht wählbar",
    );
  });

  it("meldet, wenn der Kalenderklick einen anderen Tag liefert", async () => {
    const http = stiepelJumpServer({
      [`${AJAX}3.0.0.41.7.1.1.39.1.1.11.1.1.4.7.1.1`]: fixture("bookandplay/stiepel-0.html"),
    });
    await expect(bookAndPlayAdapter.fetchDay(stiepel, "2027-01-08", ctxFor(http))).rejects.toThrow(
      "Kalender lieferte 2026-12-30 statt 2027-01-08",
    );
  });

  it("begrenzt die Anzahl der Schritte", async () => {
    // Ein Server ohne Kalender, der immer denselben Tag mit Folgetag-Link liefert, darf keine
    // Endlosschleife erzeugen.
    const body = fixture("bookandplay/stiepel-0.html").replace(
      "Ajax.Updater('calendarUpConId'",
      "x(",
    );
    const http = new FakeHttpClient().on(() => ({ body }));
    await expect(bookAndPlayAdapter.fetchDay(stiepel, "2027-03-01", ctxFor(http))).rejects.toThrow(
      "nicht erreichbar",
    );
    expect(http.calls).toHaveLength(MAX_DAY_STEPS + 1);
  });
});

describe("bookAndPlayAdapter.bookingUrl / dayCacheKey", () => {
  it("verlinkt die Einstiegsseite des Vereins", () => {
    expect(bookAndPlayAdapter.bookingUrl(stiepel, "2027-01-01")).toMatch(
      /wa\/platz_buchen\?id=WTV-3163$/,
    );
  });

  it("unterscheidet Cache-Schlüssel nach Verein, Reiter, Ausnahmen und Tag", () => {
    expect(dayCacheKey(stiepel, "2027-01-01")).toBe("bookandplay:WTV-3163:Tennishalle::2027-01-01");
    expect(
      dayCacheKey({ ...stiepel, tab: undefined, ignoreCourts: ["A", "B"] }, "2027-01-01"),
    ).toBe("bookandplay:WTV-3163:*:A,B:2027-01-01");
  });
});

describe("bookAndPlayAdapter.prefetchDays", () => {
  const prefetch = bookAndPlayAdapter.prefetchDays!;

  it("lädt mehrere Tage in einer Sitzung; fetchDay schließt sich an", async () => {
    const http = stiepelServer();
    const ctx = ctxFor(http);
    const done = prefetch(stiepel, ["2027-01-01", "2026-12-30", "2026-12-31"], ctx);
    const days = await Promise.all([
      bookAndPlayAdapter.fetchDay(stiepel, "2027-01-01", ctx),
      bookAndPlayAdapter.fetchDay(stiepel, "2026-12-30", ctx),
    ]);
    await done;
    expect(days.map((day) => day.date)).toEqual(["2027-01-01", "2026-12-30"]);
    expect((await bookAndPlayAdapter.fetchDay(stiepel, "2026-12-31", ctx)).date).toBe("2026-12-31");
    // Einstieg + 2× Folgetag, kein Kalender, keine zweite Sitzung.
    expect(http.calls).toHaveLength(3);
  });

  it("überspringt bereits geladene Tage und startet dann keine Sitzung", async () => {
    const http = stiepelServer();
    const ctx = ctxFor(http);
    await bookAndPlayAdapter.fetchDay(stiepel, "2026-12-30", ctx);
    await prefetch(stiepel, ["2026-12-30"], ctx);
    expect(http.calls).toHaveLength(1);
  });

  it("hört auf, sobald der letzte angefragte Tag erreicht ist", async () => {
    const http = stiepelServer();
    await prefetch(stiepel, ["2026-12-30", "2026-12-31"], ctxFor(http));
    expect(http.calls).toHaveLength(2);
  });

  it("meldet Tage vor dem ersten angezeigten Tag und unerreichbare Tage einzeln", async () => {
    const http = new FakeHttpClient().on(() => ({
      body: fixture("bookandplay/stiepel-0.html").replace(
        "Ajax.Updater('BAPBookingTemplateNCUpCon', '/cgi-bin/WebObjects/BookAndPlay.woa/ajax/0.0.0.41.7.1.1.29.1'",
        "x(",
      ),
    }));
    const ctx = ctxFor(http);
    await prefetch(stiepel, ["2026-12-29", "2026-12-30", "2027-01-02"], ctx);
    await expect(bookAndPlayAdapter.fetchDay(stiepel, "2026-12-29", ctx)).rejects.toThrow(
      "liegt vor dem ersten Tag",
    );
    expect((await bookAndPlayAdapter.fetchDay(stiepel, "2026-12-30", ctx)).date).toBe("2026-12-30");
    await expect(bookAndPlayAdapter.fetchDay(stiepel, "2027-01-02", ctx)).rejects.toThrow(
      "2027-01-02 ist nicht erreichbar",
    );
  });

  it("gibt einen Fehler der Sitzung an alle offenen Tage weiter", async () => {
    const http = new FakeHttpClient().on(() => ({ body: "<html>kaputt</html>" }));
    const ctx = ctxFor(http);
    await prefetch(stiepel, ["2026-12-30", "2026-12-31"], ctx);
    await expect(bookAndPlayAdapter.fetchDay(stiepel, "2026-12-31", ctx)).rejects.toBeInstanceOf(
      UnexpectedFormatError,
    );
  });
});
