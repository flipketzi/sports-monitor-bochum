// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import type { SourceStatus } from "@/server/availability-service";
import { StatusView } from "./StatusView";

const TZ = "Europe/Berlin";

function source(overrides: Partial<SourceStatus> & { id: string }): SourceStatus {
  const { id, ...rest } = overrides;
  return {
    club: { id, name: `Club ${id}` },
    facility: { id: "halle", label: "Halle", kind: "indoor" },
    provider: "ebusy",
    inSeason: true,
    ...rest,
  };
}

const checkedAt = "2027-01-07T09:30:00.000Z";

describe("StatusView", () => {
  it("zeigt Zusammenfassung, Zustand, Zeitpunkt und Dauer je Quelle", () => {
    render(
      <StatusView
        timeZone={TZ}
        sources={[
          source({
            id: "a",
            provider: "bookandplay",
            health: { outcome: "ok", checkedAt, date: "2027-01-07", durationMs: 850, courts: 3 },
          }),
          source({
            id: "b",
            provider: "neu",
            health: {
              outcome: "format-changed",
              checkedAt,
              date: "2027-01-07",
              durationMs: 2340,
              message: "BookAndPlay: Reiter fehlt",
            },
          }),
          source({ id: "c" }),
          source({ id: "d", inSeason: false }),
        ]}
      />,
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Status der Quellen");
    expect(screen.getByText("1 von 2 abgefragten Quellen OK")).toBeInTheDocument();
    const rows = screen.getAllByRole("row").slice(1);
    expect(within(rows[0]!).getByText("Book&Play")).toBeInTheDocument();
    expect(within(rows[0]!).getByText("OK")).toBeInTheDocument();
    expect(within(rows[0]!).getByText("3 Plätze")).toBeInTheDocument();
    expect(within(rows[0]!).getByText("10:30 Uhr")).toBeInTheDocument();
    expect(within(rows[0]!).getByText("850 ms")).toBeInTheDocument();
    expect(within(rows[1]!).getByText("neu")).toBeInTheDocument();
    expect(within(rows[1]!).getByText("Seite verändert")).toBeInTheDocument();
    expect(within(rows[1]!).getByText(/Adapter muss angepasst/)).toBeInTheDocument();
    expect(within(rows[1]!).getByText("BookAndPlay: Reiter fehlt")).toBeInTheDocument();
    expect(within(rows[1]!).getByText("2,3 s")).toBeInTheDocument();
    expect(within(rows[2]!).getByText("Noch nicht abgefragt")).toBeInTheDocument();
    expect(within(rows[3]!).getByText("Außerhalb der Saison")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("zeigt ohne Abrufe einen Hinweis und den Prüfknopf, wenn eine Aktion vorhanden ist", () => {
    render(
      <StatusView timeZone={TZ} sources={[source({ id: "a" })]} checkAction={async () => {}} />,
    );
    expect(screen.getByText("Noch keine Quelle abgefragt")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Jetzt alle prüfen" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Status" })).toHaveAttribute("aria-current", "page");
  });

  it("zeigt Fehler ohne Meldung nur mit Erklärung", () => {
    render(
      <StatusView
        timeZone={TZ}
        sources={[
          source({
            id: "a",
            health: { outcome: "error", checkedAt, date: "2027-01-07", durationMs: 10 },
          }),
          source({
            id: "b",
            health: { outcome: "ok", checkedAt, date: "2027-01-07", durationMs: 10 },
          }),
          source({
            id: "c",
            health: { outcome: "ok", checkedAt, date: "2027-01-07", durationMs: 10, courts: 1 },
          }),
        ]}
      />,
    );
    expect(screen.getByText("Fehler")).toBeInTheDocument();
    expect(screen.queryByText(/Plätze$/)).not.toBeInTheDocument();
    expect(screen.getByText("1 Platz")).toBeInTheDocument();
  });
});
