// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import { defaultQuery } from "@/domain/query";
import {
  buildClub,
  buildClubAvailability,
  buildDay,
  buildFacility,
  buildFacilityAvailability,
} from "@/testing/builders";
import { ClubDetailView, ClubWeekRow } from "./ClubDetailView";

const today = "2027-01-07";
const query = { ...defaultQuery(today), fromHour: 18, toHour: 21 };
const h = (hours: number) => hours * 60;

const halle = buildFacility({ id: "halle", label: "Halle", surface: "Teppich" });
const aussen = buildFacility({
  id: "aussen",
  label: "Außenplätze",
  kind: "outdoor",
  season: { from: "04-01", to: "10-31" },
  guests: { access: "with-member", registrationRequired: true, note: "Nur mit Mitglied." },
  source: { provider: "manual" },
});
const club = buildClub({
  id: "tc",
  name: "TC Test",
  logo: "/logos/tc.png",
  website: "https://tc.example",
  phone: "0234 000000",
  geo: { lat: 51.4936, lon: 7.2868 },
  address: "Weg 1, Bochum",
  notes: "Parkplätze am Platz.",
  facilities: [halle, aussen],
});

function inTable(row: React.ReactNode) {
  return render(
    <table>
      <tbody>{row}</tbody>
    </table>,
  );
}

describe("ClubDetailView", () => {
  it("zeigt Steckbrief, Anlagen mit Gastregeln, Tageskarte und Vorschau", () => {
    render(
      <ClubDetailView
        club={club}
        day={buildClubAvailability({ id: "tc", name: "TC Test" })}
        query={query}
        today={today}
        timeZone="Europe/Berlin"
        favorites={{ favorites: new Set(["tc"]), toggle: async () => undefined }}
        start={{ lat: 51.4787, lon: 7.2232, label: "Hbf" }}
      >
        <tr>
          <td>Zeile</td>
        </tr>
      </ClubDetailView>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "TC Test" })).toBeInTheDocument();
    expect(screen.getByText("Weg 1, Bochum")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Website des Vereins/ })).toHaveAttribute(
      "href",
      "https://tc.example",
    );
    expect(screen.getByText("Telefon 0234 000000")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Route (ca. 4,7 km ab Hbf)" })).toHaveAttribute(
      "href",
      expect.stringContaining("destination=51.4936,7.2868"),
    );
    expect(screen.getAllByRole("button", { name: "TC Test als Favorit" })[0]).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("link", { name: "In der Tagesübersicht zeigen" })).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/\?.*from=18.*#tc$/),
    );
    expect(screen.getByText("Parkplätze am Platz.")).toBeInTheDocument();

    const facts = screen.getAllByRole("listitem");
    expect(facts[0]).toHaveTextContent("Teppich, ganzjährig, eBuSy");
    expect(facts[0]).not.toHaveTextContent("Halle, ");
    expect(facts[0]).toHaveTextContent("Gäste willkommen");
    expect(facts[1]).toHaveTextContent("Draußen, Saison 01.04.–31.10., ohne Online-Buchung");
    expect(facts[1]).toHaveTextContent("Registrierung im Buchungssystem nötig");
    expect(facts[1]).toHaveTextContent("Nur mit Mitglied.");

    expect(screen.getByRole("heading", { level: 2, name: "Heute, 18–21 Uhr" })).toBeInTheDocument();
    expect(screen.getByRole("article")).toBeInTheDocument();
    const table = screen.getByRole("table");
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["Tag", "Halle", "Außenplätze"]);
    expect(within(table).getByText("Zeile")).toBeInTheDocument();
  });

  it("verlinkt die Route auch ohne Startpunkt", () => {
    render(
      <ClubDetailView
        club={club}
        day={undefined}
        query={query}
        today={today}
        timeZone="Europe/Berlin"
      >
        {null}
      </ClubDetailView>,
    );
    expect(screen.getByRole("link", { name: "Route" })).toBeInTheDocument();
  });

  it("kommt ohne Website, Telefon, Notizen und Tagesdaten aus", () => {
    render(
      <ClubDetailView
        club={buildClub({ id: "x", name: "X" })}
        day={undefined}
        query={query}
        today={today}
        timeZone="Europe/Berlin"
      >
        {null}
      </ClubDetailView>,
    );
    expect(screen.queryByRole("link", { name: /Website/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/Telefon/)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Route/ })).not.toBeInTheDocument();
    expect(screen.getByText("Mitte")).toBeInTheDocument();
    expect(screen.getByText("Für diesen Tag liegen keine Daten vor.")).toBeInTheDocument();
  });
});

describe("ClubWeekRow", () => {
  it("zeigt je Anlage eine Zelle und verlinkt den Tag auf die Vereinsseite", async () => {
    const day = buildDay([
      buildClubAvailability({ id: "tc", name: "TC Test" }, [
        buildFacilityAvailability(
          {
            courts: [
              { court: { id: "1", name: "Platz 1" }, free: [{ start: h(18), end: h(20) }] },
              { court: { id: "2", name: "Platz 2" }, free: [{ start: h(19), end: h(21) }] },
            ],
          },
          { id: "halle" },
        ),
        buildFacilityAvailability({ status: "off-season", courts: [] }, { id: "aussen" }),
      ]),
    ]);
    inTable(
      await ClubWeekRow({
        club,
        date: "2027-01-09",
        today,
        query,
        load: Promise.resolve(day),
      }),
    );
    const link = screen.getByRole("link", { name: "Sa. 09.01." });
    expect(link).toHaveAttribute("href", expect.stringMatching(/^\/verein\/tc\?.*date=2027-01-09/));
    const cells = screen.getAllByRole("cell");
    expect(cells[0]).toHaveTextContent("2 Plätzeab 18:00");
    expect(cells[1]).toHaveTextContent("–");
  });

  it("zeigt Striche, wenn der Verein an dem Tag fehlt", async () => {
    inTable(
      await ClubWeekRow({ club, date: today, today, query, load: Promise.resolve(buildDay([])) }),
    );
    expect(screen.getAllByRole("cell").map((cell) => cell.textContent)).toEqual(["–", "–"]);
  });
});
