import { isInSeason } from "@/config/season";
import type { Registry } from "@/config/schema";
import type { IsoDate } from "@/domain/time";
import { bindAdapter } from "@/providers/registry";
import type { AdapterMap, FetchContext } from "@/providers/types";

export interface ProviderCheckResult {
  club: string;
  facility: string;
  provider: string;
  /** ok: Abruf erfolgreich · error: fehlgeschlagen · skipped: außerhalb der Saison */
  status: "ok" | "error" | "skipped";
  courts?: number;
  occupancies?: number;
  error?: string;
}

/**
 * Canary: fragt jede angebundene Facility direkt ab, um Strukturänderungen der
 * Plattformen früh zu erkennen. Facilities außerhalb ihrer Saison werden übersprungen,
 * weil Anbieter z. B. Außenplatz-Reiter im Winter ganz ausblenden.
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
      if (!isInSeason(facility.season, date)) {
        results.push({ ...base, status: "skipped" });
        continue;
      }
      try {
        const schedule = await adapter.fetchDay(date, ctx);
        results.push({
          ...base,
          status: "ok",
          courts: schedule.courts.length,
          occupancies: schedule.occupancies.length,
        });
      } catch (error) {
        results.push({
          ...base,
          status: "error",
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
  }
  return results;
}

export function formatCheckReport(results: readonly ProviderCheckResult[]): string {
  const lines = results.map((r) => {
    const name = `${r.club}/${r.facility} (${r.provider})`;
    if (r.status === "ok") return `OK     ${name}: ${r.courts} Plätze, ${r.occupancies} Belegungen`;
    if (r.status === "skipped") return `SKIP   ${name}: außerhalb der Saison`;
    return `FEHLER ${name}: ${r.error}`;
  });
  const checked = results.filter((r) => r.status !== "skipped");
  const ok = checked.filter((r) => r.status === "ok").length;
  lines.push(
    `${ok}/${checked.length} Quellen erreichbar, ${results.length - checked.length} übersprungen`,
  );
  return lines.join("\n");
}
