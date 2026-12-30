import { HttpError, NetworkError, TimeoutError } from "./errors";
import { FetchHttpClient, type FetchHttpClientOptions } from "./http-client";
import { HostRateLimiter } from "./rate-limiter";

function client(fetchImpl: typeof fetch, overrides: Partial<FetchHttpClientOptions> = {}) {
  const sleep = vi.fn().mockResolvedValue(undefined);
  const http = new FetchHttpClient({
    userAgent: "TestAgent/1.0",
    timeoutMs: 1000,
    retries: 1,
    retryDelayMs: 100,
    fetch: fetchImpl,
    sleep,
    ...overrides,
  });
  return { http, sleep };
}

const ok = (body = "ok", init: ResponseInit = {}) =>
  new Response(body, { status: 200, headers: { "content-type": "text/html" }, ...init });

describe("FetchHttpClient", () => {
  it("liefert Body, Status und Content-Type und setzt User-Agent und Header", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(ok("<html>"));
    const { http } = client(fetchImpl);

    const response = await http.get("https://a.de/x", { headers: { Accept: "application/json" } });

    expect(response).toEqual({
      url: "https://a.de/x",
      status: 200,
      contentType: "text/html",
      body: "<html>",
      setCookies: [],
    });
    const init = fetchImpl.mock.calls[0]![1]!;
    expect(init.headers).toMatchObject({
      "User-Agent": "TestAgent/1.0",
      Accept: "application/json",
    });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("übernimmt die endgültige URL nach Weiterleitungen", async () => {
    const response = ok();
    Object.defineProperty(response, "url", { value: "https://a.de/login" });
    const { http } = client(vi.fn<typeof fetch>().mockResolvedValue(response));
    expect((await http.get("https://a.de/x")).url).toBe("https://a.de/login");
  });

  it("gibt Set-Cookie-Header einzeln weiter", async () => {
    const headers = new Headers();
    headers.append("set-cookie", "wosid=abc; Path=/");
    headers.append("set-cookie", "woinst=11");
    const { http } = client(vi.fn<typeof fetch>().mockResolvedValue(new Response("", { headers })));
    expect((await http.get("https://a.de/x")).setCookies).toEqual([
      "wosid=abc; Path=/",
      "woinst=11",
    ]);
  });

  it("liefert einen leeren Content-Type, wenn der Header fehlt", async () => {
    const response = new Response(new Uint8Array([111, 107]), { status: 200 });
    response.headers.delete("content-type");
    const { http } = client(vi.fn<typeof fetch>().mockResolvedValue(response));
    expect((await http.get("https://a.de/x")).contentType).toBe("");
  });

  it("wirft HttpError ohne Wiederholung bei 4xx", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response("", { status: 404 }));
    const { http } = client(fetchImpl);
    await expect(http.get("https://a.de/x")).rejects.toMatchObject({
      name: "HttpError",
      status: 404,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("wiederholt bei 5xx mit Wartezeit und hat dann Erfolg", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(ok("zweiter Versuch"));
    const { http, sleep } = client(fetchImpl);
    expect((await http.get("https://a.de/x")).body).toBe("zweiter Versuch");
    expect(sleep).toHaveBeenCalledWith(100);
  });

  it("gibt nach allen Versuchen den letzten Fehler weiter", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response("", { status: 429 }));
    const { http } = client(fetchImpl, { retries: 2 });
    await expect(http.get("https://a.de/x")).rejects.toBeInstanceOf(HttpError);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("übersetzt Netzwerkfehler und wiederholt sie", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockRejectedValue(new TypeError("fetch failed"));
    const { http } = client(fetchImpl);
    const error = await http.get("https://a.de/x").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(NetworkError);
    expect((error as NetworkError).cause).toBeInstanceOf(TypeError);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("übersetzt Zeitüberschreitungen", async () => {
    const timeout = new DOMException("The operation timed out.", "TimeoutError");
    const { http } = client(vi.fn<typeof fetch>().mockRejectedValue(timeout), { retries: 0 });
    await expect(http.get("https://a.de/x")).rejects.toBeInstanceOf(TimeoutError);
  });

  it("bricht eine hängende Anfrage nach dem Timeout ab", async () => {
    const hanging: typeof fetch = (_, init) =>
      new Promise((_, reject) =>
        init?.signal?.addEventListener("abort", () => reject(init.signal?.reason)),
      );
    const { http } = client(hanging, { retries: 0, timeoutMs: 20 });
    await expect(http.get("https://a.de/x")).rejects.toBeInstanceOf(TimeoutError);
  });

  it("fragt vor jedem Versuch den Rate-Limiter pro Host", async () => {
    const rateLimiter = { acquire: vi.fn().mockResolvedValue(undefined) };
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("", { status: 500 }))
      .mockResolvedValueOnce(ok());
    const { http } = client(fetchImpl, { rateLimiter });
    await http.get("https://club.ebusy.de/halle");
    expect(rateLimiter.acquire).toHaveBeenCalledTimes(2);
    expect(rateLimiter.acquire).toHaveBeenCalledWith("club.ebusy.de");
  });

  it("nutzt ohne Angaben das globale fetch", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(ok("global"));
    const http = new FetchHttpClient({
      userAgent: "x",
      timeoutMs: 1000,
      retries: 0,
      retryDelayMs: 0,
    });
    expect((await http.get("https://a.de/")).body).toBe("global");
    expect(spy).toHaveBeenCalled();
  });
});

describe("HttpError", () => {
  it.each([
    [500, true],
    [503, true],
    [429, true],
    [404, false],
    [403, false],
  ])("Status %i wiederholbar: %s", (status, retryable) => {
    expect(new HttpError(status, "https://a.de").retryable).toBe(retryable);
  });
});

describe("HostRateLimiter", () => {
  it("hält den Mindestabstand pro Host ein und behandelt Hosts unabhängig", async () => {
    let now = 1000;
    const sleep = vi.fn(async (ms: number) => {
      now += ms;
    });
    const limiter = new HostRateLimiter({ minIntervalMs: 500, now: () => now, sleep });

    await limiter.acquire("a.de");
    await limiter.acquire("b.de");
    expect(sleep).not.toHaveBeenCalled();

    await limiter.acquire("a.de");
    expect(sleep).toHaveBeenLastCalledWith(500);

    now += 2000;
    await limiter.acquire("a.de");
    expect(sleep).toHaveBeenCalledTimes(1);
  });

  it("reiht gleichzeitige Anfragen nacheinander ein", async () => {
    const waits: number[] = [];
    const limiter = new HostRateLimiter({
      minIntervalMs: 300,
      now: () => 0,
      sleep: async (ms) => {
        waits.push(ms);
      },
    });
    await Promise.all([limiter.acquire("a.de"), limiter.acquire("a.de"), limiter.acquire("a.de")]);
    expect(waits).toEqual([300, 600]);
  });

  it("wartet ohne injiziertes sleep wirklich", async () => {
    const limiter = new HostRateLimiter({ minIntervalMs: 20 });
    const start = Date.now();
    await limiter.acquire("a.de");
    await limiter.acquire("a.de");
    expect(Date.now() - start).toBeGreaterThanOrEqual(15);
  });
});
