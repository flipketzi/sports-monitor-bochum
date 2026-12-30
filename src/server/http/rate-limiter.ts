export type Sleep = (ms: number) => Promise<void>;

export const realSleep: Sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export interface RateLimiter {
  /** Wartet, bis eine weitere Anfrage an `host` erlaubt ist. */
  acquire(host: string): Promise<void>;
}

export interface HostRateLimiterOptions {
  /** Mindestabstand zwischen zwei Anfragen an denselben Host. */
  minIntervalMs: number;
  now?: () => number;
  sleep?: Sleep;
}

/**
 * Begrenzt die Anfragerate pro Host (Fair Use gegenüber den Vereinssystemen).
 * Anfragen an verschiedene Hosts laufen unabhängig voneinander.
 */
export class HostRateLimiter implements RateLimiter {
  private readonly nextFree = new Map<string, number>();
  private readonly now: () => number;
  private readonly sleep: Sleep;

  constructor(private readonly options: HostRateLimiterOptions) {
    this.now = options.now ?? Date.now;
    this.sleep = options.sleep ?? realSleep;
  }

  async acquire(host: string): Promise<void> {
    const now = this.now();
    const slot = Math.max(now, this.nextFree.get(host) ?? 0);
    this.nextFree.set(host, slot + this.options.minIntervalMs);
    const wait = slot - now;
    if (wait > 0) await this.sleep(wait);
  }
}
