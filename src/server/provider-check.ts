import type { Registry } from "@/config/schema";
import type { IsoDate } from "@/domain/time";
import { bindAdapter } from "@/providers/registry";
import type { AdapterMap, FetchContext } from "@/providers/types";

export interface ProviderCheckResult {
  club: string;
  facility: string;
  provider: string;
  ok: boolean;
  courts?: number;
  occupancies?: number;
  error?: string;
}

/**
 * Canary: fragt jede angebundene Facility direkt (ohne Saisonprüfung) ab, um
 * Strukturänderungen der Plattformen früh zu erkennen.
 */
export async function checkProviders(
  registry: Registry,
  adapters: AdapterMap,
  ctx: FetchContext,
  date: IsoDate,
): Promise<ProviderCheckResult[]> {
  const results: ProviderCheckResult[] = [];
  for (const club of registry.clubs) {
    for (const facility of club.facilities) {
      const adapter = bindAdapter(adapters, facility.source);
      if (!adapter) continue;
      const base = { club: club.id, facility: facility.id, provider: adapter.provider };
      try {
        const schedule = await adapter.fetchDay(date, ctx);
        results.push({
          ...base,
          ok: true,
          courts: schedule.courts.length,
          occupancies: schedule.occupancies.length,
        });
      } catch (error) {
        results.push({
          ...base,
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
  }
  return results;
}

export function formatCheckReport(results: readonly ProviderCheckResult[]): string {
  const lines = results.map((r) =>
    r.ok
      ? `OK    ${r.club}/${r.facility} (${r.provider}): ${r.courts} Plätze, ${r.occupancies} Belegungen`
      : `FEHLER ${r.club}/${r.facility} (${r.provider}): ${r.error}`,
  );
  const failed = results.filter((r) => !r.ok).length;
  lines.push(`${results.length - failed}/${results.length} Quellen erreichbar`);
  return lines.join("\n");
}
