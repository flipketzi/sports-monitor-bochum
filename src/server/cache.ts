export interface CacheResult<T> {
  value: T;
  /** Zeitpunkt (ms seit Epoch), zu dem der Wert geladen wurde. */
  storedAt: number;
  /** true, wenn der Wert abgelaufen ist und nur wegen eines Ladefehlers geliefert wird. */
  stale: boolean;
}

/**
 * Cache mit Lade-Funktion. Implementierungen müssen
 * - gleichzeitige Anfragen auf denselben Schlüssel bündeln (nur ein Ladevorgang),
 * - bei Ladefehlern einen abgelaufenen Wert als `stale` liefern, falls vorhanden.
 */
export interface Cache {
  getOrLoad<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<CacheResult<T>>;
}

export interface MemoryCacheOptions {
  /** Maximale Anzahl Einträge (älteste zuerst verdrängt). */
  maxEntries?: number;
  /** Wie lange ein abgelaufener Wert noch als Notlösung dienen darf. */
  staleTtlMs?: number;
  /** Wie lange ein Ladefehler gemerkt wird, bevor erneut geladen wird (schont die Quelle). */
  errorTtlMs?: number;
  now?: () => number;
}

interface ValueEntry {
  kind: "value";
  value: unknown;
  storedAt: number;
  expiresAt: number;
}

interface ErrorEntry {
  kind: "error";
  error: unknown;
  expiresAt: number;
}

/** In-Memory-Cache mit TTL, LRU-Verdrängung, Request-Coalescing und Stale-Fallback. */
export class MemoryCache implements Cache {
  private readonly values = new Map<string, ValueEntry>();
  private readonly errors = new Map<string, ErrorEntry>();
  private readonly inflight = new Map<string, Promise<CacheResult<unknown>>>();
  private readonly maxEntries: number;
  private readonly staleTtlMs: number;
  private readonly errorTtlMs: number;
  private readonly now: () => number;

  constructor(options: MemoryCacheOptions = {}) {
    this.maxEntries = options.maxEntries ?? 1000;
    this.staleTtlMs = options.staleTtlMs ?? 6 * 60 * 60 * 1000;
    this.errorTtlMs = options.errorTtlMs ?? 60 * 1000;
    this.now = options.now ?? Date.now;
  }

  get size(): number {
    return this.values.size;
  }

  async getOrLoad<T>(
    key: string,
    ttlMs: number,
    loader: () => Promise<T>,
  ): Promise<CacheResult<T>> {
    const now = this.now();
    const entry = this.values.get(key);
    if (entry && entry.expiresAt > now) {
      this.touch(key, entry);
      return { value: entry.value as T, storedAt: entry.storedAt, stale: false };
    }

    const failure = this.errors.get(key);
    if (failure && failure.expiresAt > now) return this.fallback<T>(key, failure.error);

    const pending = this.inflight.get(key);
    if (pending) return pending as Promise<CacheResult<T>>;

    const load = this.load(key, ttlMs, loader);
    this.inflight.set(key, load);
    try {
      return await load;
    } finally {
      this.inflight.delete(key);
    }
  }

  private async load<T>(
    key: string,
    ttlMs: number,
    loader: () => Promise<T>,
  ): Promise<CacheResult<T>> {
    try {
      const value = await loader();
      const storedAt = this.now();
      this.errors.delete(key);
      this.touch(key, { kind: "value", value, storedAt, expiresAt: storedAt + ttlMs });
      return { value, storedAt, stale: false };
    } catch (error) {
      this.errors.set(key, { kind: "error", error, expiresAt: this.now() + this.errorTtlMs });
      return this.fallback<T>(key, error);
    }
  }

  private fallback<T>(key: string, error: unknown): CacheResult<T> {
    const entry = this.values.get(key);
    if (entry && entry.expiresAt + this.staleTtlMs > this.now()) {
      return { value: entry.value as T, storedAt: entry.storedAt, stale: true };
    }
    throw error;
  }

  private touch(key: string, entry: ValueEntry): void {
    this.values.delete(key);
    this.values.set(key, entry);
    while (this.values.size > this.maxEntries) {
      const oldest = this.values.keys().next().value as string;
      this.values.delete(oldest);
      this.errors.delete(oldest);
    }
  }
}
