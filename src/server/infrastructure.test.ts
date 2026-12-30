import { MemoryCache } from "./cache";
import { mapWithConcurrency } from "./concurrency";
import { consoleLogger, silentLogger } from "./logger";

function createCache(options: ConstructorParameters<typeof MemoryCache>[0] = {}) {
  let now = 0;
  const cache = new MemoryCache({ now: () => now, ...options });
  return { cache, advance: (ms: number) => (now += ms) };
}

describe("MemoryCache", () => {
  it("lädt einmal und liefert danach aus dem Cache", async () => {
    const { cache, advance } = createCache();
    const loader = vi.fn().mockResolvedValue("wert");

    expect(await cache.getOrLoad("k", 1000, loader)).toEqual({
      value: "wert",
      storedAt: 0,
      stale: false,
    });
    advance(999);
    expect((await cache.getOrLoad("k", 1000, loader)).value).toBe("wert");
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it("lädt nach Ablauf der TTL neu", async () => {
    const { cache, advance } = createCache();
    const loader = vi.fn().mockResolvedValueOnce("alt").mockResolvedValueOnce("neu");
    await cache.getOrLoad("k", 1000, loader);
    advance(1000);
    expect(await cache.getOrLoad("k", 1000, loader)).toEqual({
      value: "neu",
      storedAt: 1000,
      stale: false,
    });
  });

  it("bündelt gleichzeitige Anfragen auf denselben Schlüssel", async () => {
    const { cache } = createCache();
    let resolve!: (value: string) => void;
    const loader = vi.fn(() => new Promise<string>((r) => (resolve = r)));

    const first = cache.getOrLoad("k", 1000, loader);
    const second = cache.getOrLoad("k", 1000, loader);
    resolve("einmal");

    expect((await first).value).toBe("einmal");
    expect((await second).value).toBe("einmal");
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it("liefert bei Ladefehler den abgelaufenen Wert als stale", async () => {
    const { cache, advance } = createCache({ staleTtlMs: 5000 });
    await cache.getOrLoad("k", 1000, async () => "alt");
    advance(2000);
    const result = await cache.getOrLoad("k", 1000, async () => {
      throw new Error("down");
    });
    expect(result).toEqual({ value: "alt", storedAt: 0, stale: true });
  });

  it("wirft den Fehler, wenn kein ausreichend frischer Wert vorhanden ist", async () => {
    const { cache, advance } = createCache({ staleTtlMs: 5000 });
    await expect(
      cache.getOrLoad("x", 1000, () => Promise.reject(new Error("down"))),
    ).rejects.toThrow("down");

    await cache.getOrLoad("k", 1000, async () => "alt");
    advance(1000 + 5000);
    await expect(
      cache.getOrLoad("k", 1000, () => Promise.reject(new Error("weg"))),
    ).rejects.toThrow("weg");
  });

  it("merkt sich Fehler kurz, um die Quelle nicht zu überlasten", async () => {
    const { cache, advance } = createCache({ errorTtlMs: 1000 });
    const loader = vi.fn().mockRejectedValueOnce(new Error("down")).mockResolvedValue("wieder da");

    await expect(cache.getOrLoad("k", 1000, loader)).rejects.toThrow("down");
    await expect(cache.getOrLoad("k", 1000, loader)).rejects.toThrow("down");
    expect(loader).toHaveBeenCalledTimes(1);

    advance(1000);
    expect((await cache.getOrLoad("k", 1000, loader)).value).toBe("wieder da");
  });

  it("liefert während der Fehlerpause einen vorhandenen Wert als stale", async () => {
    const { cache, advance } = createCache({ errorTtlMs: 1000 });
    await cache.getOrLoad("k", 100, async () => "alt");
    advance(100);
    await cache.getOrLoad("k", 100, () => Promise.reject(new Error("down")));
    const loader = vi.fn();
    expect(await cache.getOrLoad("k", 100, loader)).toMatchObject({ value: "alt", stale: true });
    expect(loader).not.toHaveBeenCalled();
  });

  it("verdrängt den am längsten unbenutzten Eintrag", async () => {
    const { cache } = createCache({ maxEntries: 2 });
    await cache.getOrLoad("a", 1000, async () => 1);
    await cache.getOrLoad("b", 1000, async () => 2);
    await cache.getOrLoad("a", 1000, async () => 0); // Treffer → a wird „frisch“
    await cache.getOrLoad("c", 1000, async () => 3);

    expect(cache.size).toBe(2);
    expect((await cache.getOrLoad("a", 1000, async () => -1)).value).toBe(1);
    const reload = vi.fn().mockResolvedValue(22);
    await cache.getOrLoad("b", 1000, reload);
    expect(reload).toHaveBeenCalled();
  });

  it("nutzt ohne Optionen sinnvolle Standardwerte und die echte Uhr", async () => {
    const cache = new MemoryCache();
    const before = Date.now();
    const result = await cache.getOrLoad("k", 1000, async () => "x");
    expect(result.storedAt).toBeGreaterThanOrEqual(before);
  });
});

describe("mapWithConcurrency", () => {
  it("behält die Reihenfolge und begrenzt die Parallelität", async () => {
    let running = 0;
    let maxRunning = 0;
    const tasks = [30, 10, 20, 5].map((ms, index) => async () => {
      running++;
      maxRunning = Math.max(maxRunning, running);
      await new Promise((r) => setTimeout(r, ms));
      running--;
      return index;
    });

    expect(await mapWithConcurrency(tasks, 2)).toEqual([0, 1, 2, 3]);
    expect(maxRunning).toBe(2);
  });

  it("kommt mit leeren Listen zurecht und lehnt limit < 1 ab", async () => {
    expect(await mapWithConcurrency([], 3)).toEqual([]);
    await expect(mapWithConcurrency([], 0)).rejects.toThrow(RangeError);
  });
});

describe("Logger", () => {
  it("consoleLogger schreibt mit Präfix", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    consoleLogger.info("hallo", { a: 1 });
    consoleLogger.warn("achtung");
    expect(info).toHaveBeenCalledWith("[sports-monitor] hallo", { a: 1 });
    expect(warn).toHaveBeenCalledWith("[sports-monitor] achtung", "");
  });

  it("silentLogger schreibt nichts", () => {
    const info = vi.spyOn(console, "info");
    silentLogger.info("x");
    silentLogger.warn("y");
    expect(info).not.toHaveBeenCalled();
  });
});
