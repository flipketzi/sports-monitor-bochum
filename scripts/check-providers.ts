/**
 * Prüft alle angebundenen Quellen live: `npm run check:providers [YYYY-MM-DD]`
 * Exit-Code 1, wenn mindestens eine Quelle nicht funktioniert.
 */
import { loadRegistry } from "@/config/registry";
import { assertIsoDate, zonedNow } from "@/domain/time";
import { defaultAdapters } from "@/providers/registry";
import { MemoryCache } from "@/server/cache";
import { USER_AGENT } from "@/server/container";
import { FetchHttpClient } from "@/server/http/http-client";
import { HostRateLimiter } from "@/server/http/rate-limiter";
import { checkProviders, formatCheckReport } from "@/server/provider-check";

const registry = loadRegistry();
const date = assertIsoDate(process.argv[2] ?? zonedNow(new Date(), registry.timeZone).date);
const http = new FetchHttpClient({
  userAgent: USER_AGENT,
  timeoutMs: 10_000,
  retries: 0,
  retryDelayMs: 0,
  rateLimiter: new HostRateLimiter({ minIntervalMs: 1000 }),
});

const results = await checkProviders(
  registry,
  defaultAdapters,
  { http, cache: new MemoryCache() },
  date,
);
console.log(`Provider-Check für ${date}\n${formatCheckReport(results)}`);
process.exitCode = results.some((r) => r.status === "error") ? 1 : 0;
