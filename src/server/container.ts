import { z } from "zod";
import { loadRegistry } from "@/config/registry";
import { defaultAdapters } from "@/providers/registry";
import { AvailabilityService } from "./availability-service";
import { MemoryCache } from "./cache";
import { FetchHttpClient } from "./http/http-client";
import { HostRateLimiter } from "./http/rate-limiter";
import { consoleLogger } from "./logger";

export const USER_AGENT = "Mozilla/5.0 (compatible; SportsMonitor/0.1; private, non-commercial)";

const envSchema = z.object({
  SPORTS_MONITOR_MIN_REQUEST_INTERVAL_MS: z.coerce.number().int().min(0).default(500),
  SPORTS_MONITOR_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(1000).default(8000),
});

export type ServerEnv = z.infer<typeof envSchema>;

export function parseEnv(env: Record<string, string | undefined>): ServerEnv {
  return envSchema.parse(env);
}

/** Composition Root: verdrahtet alle Abhängigkeiten für den Produktivbetrieb. */
export function createAvailabilityService(
  env: Record<string, string | undefined> = process.env,
): AvailabilityService {
  const config = parseEnv(env);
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

const globalForService = globalThis as typeof globalThis & {
  __sportsMonitorService?: AvailabilityService;
};

/**
 * Prozessweite Instanz (überlebt auch Hot-Reloads im Dev-Modus),
 * damit Cache und Rate-Limiter über alle Anfragen geteilt werden.
 */
export function getAvailabilityService(): AvailabilityService {
  globalForService.__sportsMonitorService ??= createAvailabilityService();
  return globalForService.__sportsMonitorService;
}
