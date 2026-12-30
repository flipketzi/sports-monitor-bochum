// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import { defaultQuery } from "@/domain/query";
import {
  buildClub,
  buildClubAvailability,
  buildDay,
  buildFacilityAvailability,
} from "@/testing/builders";
import { WeekRow, WeekRowLoading, WeekView } from "./WeekView";

const today = "2027-01-07";
const query = { ...defaultQuery(today), fromHour: 18, toHour: 21 };
const clubs = [
  buildClub({ id: "a", name: "Alpha", logo: "/logos/a.png" }),
  buildClub({ id: "b", name: "Beta" }),
  buildClub({ id: "c", name: "Gamma" }),
  buildClub({ id: "d", name: "Delta" }),
];
const h = (hours: number) => hours * 60;

function inTable(row: React.ReactNode) {
  return render(
    <table>
      <tbody>{row}</tbody>
    </table>,
  );
}

describe("WeekView", () => {
  it("zeigt Zeitfenster, Vereinsspalten, Filter ohne Tag und die Zeilen", () => {
    render(
      <WeekView query={query} today={today} clubs={clubs}>
        <tr>
          <td>Zeile</td>
        </tr>
      </WeekView>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Wann ist diese Woche frei?",
    );
    expect(screen.getByText(/Zeitfenster 18–21 Uhr, mindestens 1 h/)).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader").map((th) => th.textContent)).toEqual(
      ["Tag", "AA", "BB", "GG", "DD"].map((_, i) =>
        i === 0 ? "Tag" : expect.any(String),
      ) as never,
    );
    expect(
      within(screen.getByRole("columnheader", { name: /Alpha/ })).getByRole("link"),
    ).toHaveAttribute("href", "/verein/a");
    expect(screen.getByText("Zeile")).toBeInTheDocument();
    expect(screen.queryByLabelText("Tag")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Woche" })).toHaveAttribute("aria-current", "page");
  });

  it("nennt Vereine ohne Online-Daten mit Link zur Website", () => {
    render(
      <WeekView
        query={query}
        today={today}
        clubs={clubs}
        withoutData={[
          buildClub({ id: "x", name: "Xclub", website: "https://x.de" }),
          buildClub({ id: "y", name: "Yclub" }),
        ]}
      >
        {null}
      </WeekView>,
    );
    expect(screen.getByText(/Ohne Online-Daten/)).toHaveTextContent("Xclub, Yclub");
    expect(screen.getByRole("link", { name: "Xclub" })).toHaveAttribute("href", "https://x.de");
  });

  it("erklärt, wenn keine Anlage zu den Filtern passt", () => {
    render(
      <WeekView query={query} today={today} clubs={[]}>
        {null}
      </WeekView>,
    );
    expect(screen.getByText(/Keine Anlage passt/)).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});

describe("WeekView mit Favoriten", () => {
  it("markiert Favoriten in den Spaltenköpfen und bietet den Umschalter", () => {
    render(
      <WeekView query={query} today={today} clubs={clubs} favorites={new Set(["b"])}>
        {null}
      </WeekView>,
    );
    expect(screen.getByRole("columnheader", { name: "Beta (Favorit)" })).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Alpha (Favorit)" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Nur Favoriten (1)" })).toHaveAttribute(
      "href",
      "/woche?from=18&to=21&fav=only",
    );
  });

  it("zeigt mit Startpunkt die Entfernung im Spaltenkopf", () => {
    render(
      <WeekView
        query={query}
        today={today}
        clubs={[buildClub({ id: "g", name: "Geo", geo: { lat: 51.4936, lon: 7.2868 } }), clubs[1]!]}
        location={{
          places: [],
          setStart: async () => undefined,
          start: { lat: 51.4787, lon: 7.2232, label: "Hbf" },
        }}
      >
        {null}
      </WeekView>,
    );
    expect(screen.getByRole("columnheader", { name: /Geo/ })).toHaveTextContent("ca. 4,7 km");
    expect(screen.getByRole("columnheader", { name: /Beta/ })).not.toHaveTextContent("km");
    expect(screen.getByRole("link", { name: "Alphabetisch" })).toBeInTheDocument();
  });

  it("erklärt, wenn noch keine Favoriten gesetzt sind", () => {
    render(
      <WeekView
        query={{ ...query, favorites: "only" }}
        today={today}
        clubs={[]}
        favorites={new Set()}
      >
        {null}
      </WeekView>,
    );
    expect(screen.getByText(/Noch keine Favoriten/)).toBeInTheDocument();
  });
});

describe("WeekRow", () => {
  it("verdichtet den Tag je Verein und verlinkt in die Tagesansicht", async () => {
    const day = buildDay([
      buildClubAvailability({ id: "a", name: "Alpha" }, [
        buildFacilityAvailability({
          courts: [
            { court: { id: "1", name: "1" }, free: [{ start: h(19), end: h(21) }] },
            { court: { id: "2", name: "2" }, free: [{ start: h(18), end: h(20) }] },
          ],
        }),
      ]),
      buildClubAvailability({ id: "b", name: "Beta" }, [buildFacilityAvailability({ courts: [] })]),
      buildClubAvailability({ id: "c", name: "Gamma" }, [
        buildFacilityAvailability({ status: "error", courts: [] }),
      ]),
    ]);
    inTable(await WeekRow({ date: "2027-01-09", today, clubs, query, load: Promise.resolve(day) }));

    const row = screen.getByRole("row");
    expect(within(row).getByRole("rowheader")).toHaveTextContent("Sa. 09.01.");
    const free = within(row).getByRole("link", { name: "Alpha, Sa. 09.01.: 2 frei ab 18:00" });
    expect(free).toHaveAttribute("href", "/?date=2027-01-09&from=18&to=21#a");
    expect(free).toHaveTextContent("2 Plätzeab 18:00");
    expect(within(row).getByRole("link", { name: "Beta, Sa. 09.01.: belegt" })).toBeInTheDocument();
    expect(
      within(row).getByRole("link", { name: "Gamma, Sa. 09.01.: unbekannt" }),
    ).toHaveTextContent("?");
    // Delta hat an diesem Tag keine Daten → kein Link.
    expect(within(row).getAllByRole("link")).toHaveLength(3);
    expect(within(row).getByText("–")).toBeInTheDocument();
  });

  it("schreibt einen einzelnen freien Platz im Singular", async () => {
    const day = buildDay([
      buildClubAvailability({ id: "a" }, [
        buildFacilityAvailability({
          courts: [{ court: { id: "1", name: "1" }, free: [{ start: h(18), end: h(19) }] }],
        }),
      ]),
    ]);
    inTable(
      await WeekRow({ date: today, today, clubs: [clubs[0]!], query, load: Promise.resolve(day) }),
    );
    expect(screen.getByText("1 Platz")).toBeInTheDocument();
    expect(screen.getByRole("rowheader")).toHaveTextContent("Heute");
  });
});

describe("WeekRowLoading", () => {
  it("zeigt Platzhalter je Verein", () => {
    inTable(
      <WeekRowLoading date="2027-01-10" today={today} columns={clubs.map((club) => club.id)} />,
    );
    expect(screen.getByRole("row")).toHaveAttribute("aria-busy", "true");
    expect(screen.getAllByText("lädt …")).toHaveLength(4);
    expect(screen.getByRole("rowheader")).toHaveClass("text-court-soft");
  });
});
