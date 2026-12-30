import type { HealthOutcome } from "@/server/source-health";
import type { SourceStatus } from "@/server/availability-service";
import { formatClock, PROVIDER_LABELS } from "./format";
import { SiteHeader } from "./SiteHeader";

type DisplayState = HealthOutcome | "unchecked" | "off-season";

const STATES: Record<DisplayState, { label: string; tone: string; hint?: string }> = {
  ok: { label: "OK", tone: "bg-positive-soft text-positive" },
  "login-required": {
    label: "Login nötig",
    tone: "bg-warning-soft text-warning",
    hint: "Der Verein zeigt die Belegung nur angemeldeten Nutzern.",
  },
  "format-changed": {
    label: "Seite verändert",
    tone: "bg-warning-soft text-warning",
    hint: "Die Seite des Anbieters sieht anders aus als erwartet – der Adapter muss angepasst werden.",
  },
  "out-of-range": {
    label: "Tag nicht buchbar",
    tone: "bg-neutral-soft text-ink-muted",
    hint: "Der Tag liegt außerhalb des Buchungszeitraums des Vereins.",
  },
  unreachable: {
    label: "Nicht erreichbar",
    tone: "bg-warning-soft text-warning",
    hint: "Server antwortet nicht oder mit Fehler – oft vorübergehend.",
  },
  error: { label: "Fehler", tone: "bg-warning-soft text-warning" },
  unchecked: { label: "Noch nicht abgefragt", tone: "bg-neutral-soft text-ink-muted" },
  "off-season": { label: "Außerhalb der Saison", tone: "bg-neutral-soft text-ink-muted" },
};

function displayState(source: SourceStatus): DisplayState {
  if (source.health) return source.health.outcome;
  return source.inSeason ? "unchecked" : "off-season";
}

function formatDuration(ms: number): string {
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1).replace(".", ",")} s`;
}

interface StatusViewProps {
  sources: SourceStatus[];
  timeZone: string;
  /** Server-Aktion „Jetzt prüfen“. */
  checkAction?: () => Promise<void>;
}

export function StatusView({ sources, timeZone, checkAction }: StatusViewProps) {
  const checked = sources.filter((source) => source.health);
  const ok = checked.filter((source) => source.health?.outcome === "ok").length;

  return (
    <>
      <SiteHeader
        current="/status"
        title="Status der Quellen"
        subtitle="Ob die Buchungssysteme der Vereine gerade wie erwartet antworten. Gezeigt wird der letzte echte Abruf seit dem Start der App."
      >
        <div className="flex flex-wrap items-center gap-4">
          <p className="text-2xl font-bold font-stretch-condensed text-ball">
            {checked.length > 0
              ? `${ok} von ${checked.length} abgefragten Quellen OK`
              : "Noch keine Quelle abgefragt"}
          </p>
          {checkAction && (
            <form action={checkAction}>
              <button
                type="submit"
                className="rounded-lg bg-ball px-5 py-2 text-sm font-bold text-on-ball hover:bg-ball-strong focus-visible:outline-2 focus-visible:outline-court-line"
              >
                Jetzt alle prüfen
              </button>
            </form>
          )}
        </div>
      </SiteHeader>

      <main className="mx-auto max-w-[100rem] px-4 py-6 sm:px-8">
        <div className="overflow-x-auto rounded-xl border border-line bg-surface-raised">
          <table className="w-full min-w-[48rem] text-left text-sm">
            <caption className="sr-only">Letzter Abruf je Quelle</caption>
            <thead className="border-b border-line text-xs text-ink-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Verein
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Anlage
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  System
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Zustand
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Letzter Abruf
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Dauer
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sources.map((source) => {
                const state = STATES[displayState(source)];
                const health = source.health;
                return (
                  <tr key={`${source.club.id}/${source.facility.id}`} className="align-top">
                    <td className="px-4 py-3 font-semibold text-ink">{source.club.name}</td>
                    <td className="px-4 py-3">{source.facility.label}</td>
                    <td className="px-4 py-3 text-ink-muted">
                      {PROVIDER_LABELS[source.provider] ?? source.provider}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${state.tone}`}
                      >
                        {state.label}
                      </span>
                      {health?.outcome === "ok" && health.courts !== undefined && (
                        <span className="ml-2 text-xs text-ink-muted">
                          {health.courts === 1 ? "1 Platz" : `${health.courts} Plätze`}
                        </span>
                      )}
                      {health && health.outcome !== "ok" && (
                        <p className="mt-1 max-w-md text-xs text-ink-muted">
                          {state.hint}
                          {health.message && (
                            <span className="mt-0.5 block break-all opacity-80">
                              {health.message}
                            </span>
                          )}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-ink-muted tabular-nums">
                      {health ? `${formatClock(health.checkedAt, timeZone)} Uhr` : "–"}
                    </td>
                    <td className="px-4 py-3 text-ink-muted tabular-nums">
                      {health ? formatDuration(health.durationMs) : "–"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-ink-muted">
          „Jetzt alle prüfen“ fragt jede Quelle, die heute in der Saison ist, einmal für heute ab.
          Vereine ohne Online-Anbindung erscheinen hier nicht.
        </p>
      </main>
    </>
  );
}
