import { z } from "zod";
import { loadRegistry } from "@/config/registry";
import { demoAdapters } from "@/providers/demo/adapter";
import { defaultAdapters } from "@/providers/registry";
import { AvailabilityService } from "./availability-service";
import { MemoryCache } from "./cache";
import { FetchHttpClient, type HttpClient } from "./http/http-client";
import { HostRateLimiter } from "./http/rate-limiter";
import { consoleLogger } from "./logger";
import { RainForecast } from "./weather";

export const USER_AGENT = "Mozilla/5.0 (compatible; SportsMonitor/0.1; private, non-commercial)";

const envSchema = z.object({
  SPORTS_MONITOR_MIN_REQUEST_INTERVAL_MS: z.coerce.number().int().min(0).default(500),
  SPORTS_MONITOR_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(1000).default(8000),
  /** "1": erfundene Demo-Daten ohne Netzwerkzugriff (E2E-Tests, Vorführung). */
  SPORTS_MONITOR_DEMO: z
    .enum(["0", "1"])
    .default("0")
    .transform((value) => value === "1"),
});

export type ServerEnv = z.infer<typeof envSchema>;

export function parseEnv(env: Record<string, string | undefined>): ServerEnv {
  return envSchema.parse(env);
}

export function isDemoMode(env: Record<string, string | undefined> = process.env): boolean {
  return parseEnv(env).SPORTS_MONITOR_DEMO;
}

/** Im Demo-Modus darf nichts nach außen gehen – jeder Versuch ist ein Fehler. */
export const offlineHttpClient: HttpClient = {
  get: (url) =>
    Promise.reject(new Error(`Demo-Modus: kein Netzwerkzugriff (${new URL(url).host})`)),
};

/** Composition Root: verdrahtet alle Abhängigkeiten für den Produktivbetrieb. */
export function createAvailabilityService(
  env: Record<string, string | undefined> = process.env,
): AvailabilityService {
  const config = parseEnv(env);
  if (config.SPORTS_MONITOR_DEMO) {
    return new AvailabilityService({
      registry: loadRegistry(),
      adapters: demoAdapters,
      http: offlineHttpClient,
      cache: new MemoryCache(),
      logger: consoleLogger,
    });
  }
  const http = new FetchHttpClient({
    userAgent: USER_AGENT,
    timeoutMs: config.SPORTS_MONITOR_REQUEST_TIMEOUT_MS,
    retries: 1,
    retryDelayMs: 1000,
    rateLimiter: new HostRateLimiter({
      minIntervalMs: config.SPORTS_MONITOR_MIN_REQUEST_INTERVAL_MS,
    }),
  });
  return new AvailabilityService({
    registry: loadRegistry(),
    adapters: defaultAdapters,
    http,
    cache: new MemoryCache(),
    logger: consoleLogger,
  });
}

/** Regenvorhersage: eigener, kurzer Timeout ohne Wiederholung – sie darf die Seite nie aufhalten. */
export function createRainForecast(
  env: Record<string, string | undefined> = process.env,
): RainForecast {
  const registry = loadRegistry();
  return new RainForecast({
    http: new FetchHttpClient({
      userAgent: USER_AGENT,
      timeoutMs: 3000,
      retries: 0,
      retryDelayMs: 0,
    }),
    cache: new MemoryCache({ maxEntries: 4 }),
    logger: consoleLogger,
    point: isDemoMode(env) ? undefined : registry.center,
    timeZone: registry.timeZone,
  });
}

const globalForService = globalThis as typeof globalThis & {
  __sportsMonitorService?: AvailabilityService;
  __sportsMonitorRain?: RainForecast;
};

export function getRainForecast(): RainForecast {
  globalForService.__sportsMonitorRain ??= createRainForecast();
  return globalForService.__sportsMonitorRain;
}

/**
 * Prozessweite Instanz (überlebt auch Hot-Reloads im Dev-Modus),
 * damit Cache und Rate-Limiter über alle Anfragen geteilt werden.
 */
export function getAvailabilityService(): AvailabilityService {
  globalForService.__sportsMonitorService ??= createAvailabilityService();
  return globalForService.__sportsMonitorService;
}
