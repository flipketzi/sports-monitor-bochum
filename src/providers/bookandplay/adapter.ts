import type { DaySchedule } from "@/domain/model";
import { diffDays, type IsoDate } from "@/domain/time";
import { CookieJar } from "@/server/http/cookies";
import type { HttpClient } from "@/server/http/http-client";
import { UnexpectedFormatError } from "../errors";
import type { FetchContext, ProviderAdapter } from "../types";
import { parseCalendar } from "./parse-calendar";
import { parseDayPage, toSchedule, type BookAndPlayPage } from "./parse-page";
import type { BookAndPlaySource } from "./source";
import { entryUrl } from "./urls";

/** Wie lange ein geladener Tag (auch als Zwischenschritt) wiederverwendet wird. */
export const DAY_TTL_MS = 10 * 60 * 1000;
/** Schutz vor Endlosschleifen: maximal so viele „Folgetag“-Schritte pro Abruf. */
export const MAX_DAY_STEPS = 21;
/**
 * Bis zu so vielen Tagen Abstand wird per „Folgetag“ geblättert (und die Zwischentage
 * werden mitgespeichert); weiter entfernte Tage werden über den Kalender angesprungen.
 */
export const MAX_WALK_DAYS = 2;
/** Maximal so viele Monatswechsel im Kalender (Buchungszeitraum ist ohnehin begrenzt). */
export const MAX_MONTH_STEPS = 2;

/**
 * BookAndPlay ist eine zustandsbehaftete WebObjects-Anwendung: Datum und Reiter werden
 * über Ajax-Aktionen innerhalb einer Cookie-Sitzung gewechselt. Jede Antwort enthält die
 * Aktions-URLs für den nächsten Schritt.
 */
class Session {
  private readonly jar = new CookieJar();

  constructor(
    private readonly http: HttpClient,
    private readonly ignoreCourts: readonly string[],
  ) {}

  async fetch(url: string): Promise<string> {
    const cookie = this.jar.header();
    const response = await this.http.get(url, cookie ? { headers: { Cookie: cookie } } : {});
    this.jar.store(response.setCookies);
    return response.body;
  }

  async open(url: string): Promise<BookAndPlayPage> {
    return parseDayPage(await this.fetch(url), this.ignoreCourts);
  }
}

export function dayCacheKey(source: BookAndPlaySource, date: IsoDate): string {
  return `bookandplay:${source.clubId}:${source.tab ?? "*"}:${(source.ignoreCourts ?? []).join(",")}:${date}`;
}

async function selectTab(session: Session, page: BookAndPlayPage, tab: string) {
  const target = page.tabs.find((candidate) => candidate.title === tab);
  if (!target) {
    const available = page.tabs.map((candidate) => candidate.title).join(", ") || "keine";
    throw new UnexpectedFormatError(`BookAndPlay: Reiter "${tab}" fehlt (vorhanden: ${available})`);
  }
  if (target.selected) return page;
  if (!target.url) throw new UnexpectedFormatError(`BookAndPlay: Reiter "${tab}" nicht wählbar`);
  const switched = await session.open(target.url);
  if (!switched.tabs.some((candidate) => candidate.title === tab && candidate.selected)) {
    throw new UnexpectedFormatError(`BookAndPlay: Wechsel auf Reiter "${tab}" fehlgeschlagen`);
  }
  return switched;
}

/** Springt über den Kalender direkt auf `date` (Kalender öffnen, ggf. Monat wechseln, Tag wählen). */
async function jumpTo(session: Session, calendarUrl: string, date: IsoDate) {
  const [year, month, day] = date.split("-").map(Number) as [number, number, number];
  const target = year * 12 + month;
  let calendar = parseCalendar(await session.fetch(calendarUrl));
  for (let step = 0; calendar.year * 12 + calendar.month < target; step++) {
    if (!calendar.nextMonthUrl || step >= MAX_MONTH_STEPS) {
      throw new UnexpectedFormatError(`BookAndPlay: Kalendermonat für ${date} nicht erreichbar`);
    }
    calendar = parseCalendar(await session.fetch(calendar.nextMonthUrl));
  }
  const dayUrl =
    calendar.year * 12 + calendar.month === target ? calendar.days.get(day) : undefined;
  if (!dayUrl)
    throw new UnexpectedFormatError(`BookAndPlay: ${date} ist im Kalender nicht wählbar`);
  const page = await session.open(dayUrl);
  if (page.date !== date) {
    throw new UnexpectedFormatError(`BookAndPlay: Kalender lieferte ${page.date} statt ${date}`);
  }
  return page;
}

async function walkTo(source: BookAndPlaySource, date: IsoDate, ctx: FetchContext) {
  const session = new Session(ctx.http, source.ignoreCourts ?? []);
  let page = await session.open(entryUrl(source));
  if (source.tab) page = await selectTab(session, page, source.tab);

  if (diffDays(page.date, date) > MAX_WALK_DAYS && page.calendarUrl) {
    page = await jumpTo(session, page.calendarUrl, date);
    // Der Reiter sollte erhalten bleiben; falls nicht, auf dem Zieltag erneut wählen.
    if (source.tab) page = await selectTab(session, page, source.tab);
  }

  for (let step = 0; ; step++) {
    const schedule = toSchedule(page);
    if (page.date === date) return schedule;
    if (page.date > date) {
      throw new UnexpectedFormatError(`BookAndPlay: ${date} liegt vor dem ersten Tag ${page.date}`);
    }
    // Zwischentage gleich mitspeichern – der nächste Tag kostet dann keine neue Sitzung.
    await ctx.cache.getOrLoad(dayCacheKey(source, page.date), DAY_TTL_MS, async () => schedule);
    if (!page.nextDayUrl || step >= MAX_DAY_STEPS) {
      throw new UnexpectedFormatError(`BookAndPlay: ${date} ist nicht erreichbar`);
    }
    page = await session.open(page.nextDayUrl);
  }
}

interface Pending {
  resolve(schedule: DaySchedule): void;
  reject(error: unknown): void;
}

/**
 * Meldet alle noch nicht geladenen Tage im Cache an und blättert dann in **einer** Sitzung
 * per „Folgetag“ durch. Bei einer Woche spart das gegenüber Einzelabrufen mit Kalendersprung
 * rund drei Viertel der Requests.
 */
function prefetchDays(source: BookAndPlaySource, dates: readonly IsoDate[], ctx: FetchContext) {
  const pending = new Map<IsoDate, Pending>();
  for (const date of [...new Set(dates)].sort()) {
    // getOrLoad ruft den Loader synchron auf, wenn der Tag weder gespeichert noch unterwegs ist.
    void ctx.cache
      .getOrLoad(
        dayCacheKey(source, date),
        DAY_TTL_MS,
        () => new Promise<DaySchedule>((resolve, reject) => pending.set(date, { resolve, reject })),
      )
      .catch(() => undefined);
  }
  if (pending.size === 0) return Promise.resolve();
  return walkAll(source, pending, ctx).catch((error: unknown) => {
    for (const day of pending.values()) day.reject(error);
  });
}

async function walkAll(
  source: BookAndPlaySource,
  pending: Map<IsoDate, Pending>,
  ctx: FetchContext,
) {
  const last = [...pending.keys()].at(-1)!;
  const session = new Session(ctx.http, source.ignoreCourts ?? []);
  let page = await session.open(entryUrl(source));
  if (source.tab) page = await selectTab(session, page, source.tab);

  for (let step = 0; ; step++) {
    for (const [date, day] of pending) {
      if (date < page.date) {
        day.reject(
          new UnexpectedFormatError(`BookAndPlay: ${date} liegt vor dem ersten Tag ${page.date}`),
        );
        pending.delete(date);
      }
    }
    pending.get(page.date)?.resolve(toSchedule(page));
    pending.delete(page.date);
    if (page.date >= last || pending.size === 0) return;
    if (!page.nextDayUrl || step >= MAX_DAY_STEPS) {
      throw new UnexpectedFormatError(`BookAndPlay: ${last} ist nicht erreichbar`);
    }
    page = await session.open(page.nextDayUrl);
  }
}

export const bookAndPlayAdapter: ProviderAdapter<"bookandplay"> = {
  provider: "bookandplay",

  // BookAndPlay kennt keinen Datumsparameter; der Link öffnet den heutigen Tag.
  bookingUrl: (source) => entryUrl(source),
  bookingUrlHasDate: false,
  prefetchDays,

  async fetchDay(source, date, ctx): Promise<DaySchedule> {
    const result = await ctx.cache.getOrLoad(dayCacheKey(source, date), DAY_TTL_MS, () =>
      walkTo(source, date, ctx),
    );
    return result.value;
  },
};
