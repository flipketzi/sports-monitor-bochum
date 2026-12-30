// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import { defaultQuery } from "@/domain/query";
import { buildClubAvailability, buildDay, buildFacilityAvailability } from "@/testing/builders";
import { AvailabilityView } from "./AvailabilityView";
import { ClubCard } from "./ClubCard";
import { FacilitySection } from "./FacilitySection";
import { FilterBar } from "./FilterBar";

const today = "2027-01-07";
const TZ = "Europe/Berlin";

describe("FacilitySection", () => {
  it("zeigt Plätze mit freien Zeitfenstern, Gastregel, Buchungslink und Stand", () => {
    const availability = buildFacilityAvailability(
      {
        courts: [
          {
            court: { id: "1", name: "Platz 1", description: "Traglufthalle" },
            free: [
              { start: 18 * 60, end: 20 * 60 },
              { start: 21 * 60, end: 22 * 60 },
            ],
          },
        ],
      },
      { surface: "Teppich", guests: { access: "yes", note: "Gäste 20 €/h" } },
    );
    render(<FacilitySection availability={availability} timeZone={TZ} />);

    expect(screen.getByRole("heading", { name: "Halle" })).toBeInTheDocument();
    expect(screen.getByText("Teppich")).toBeInTheDocument();
    expect(screen.getByText("Gäste willkommen")).toBeInTheDocument();
    expect(screen.getByText("Gäste 20 €/h")).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "Freie Zeiten Halle" });
    expect(within(list).getByText("Traglufthalle")).toBeInTheDocument();
    expect(within(list).getByText("18:00–20:00")).toBeInTheDocument();
    expect(within(list).getByText("21:00–22:00")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Beim Verein buchen/ })).toHaveAttribute(
      "href",
      "https://test-club.ebusy.de/court-module/1",
    );
    expect(screen.getByText("Stand 10:00 Uhr")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByText(/Tag dort selbst wählen/)).not.toBeInTheDocument();
  });

  it("macht freie Zeiten zu Buchungslinks, positioniert auf der Zeitachse", () => {
    const availability = buildFacilityAvailability({
      courts: [{ court: { id: "1", name: "Platz 1" }, free: [{ start: 9 * 60, end: 12 * 60 }] }],
    });
    render(
      <FacilitySection
        availability={availability}
        timeZone={TZ}
        axis={{ start: 8 * 60, end: 20 * 60 }}
      />,
    );
    const bar = screen.getByRole("link", { name: "09:00–12:00" });
    expect(bar).toHaveAttribute("href", "https://test-club.ebusy.de/court-module/1");
    expect(bar).toHaveAttribute("title", "Platz 1: frei 09:00–12:00 – beim Verein buchen");
    expect(bar.style.getPropertyValue("--left")).toBe(`${(1 / 12) * 100}%`);
    expect(bar.style.getPropertyValue("--width")).toBe("25%");
  });

  it("weist darauf hin, wenn der Link nicht den gewählten Tag öffnet", () => {
    render(
      <FacilitySection
        availability={buildFacilityAvailability({ bookingUrlHasDate: false })}
        timeZone={TZ}
      />,
    );
    expect(screen.getByText("(Tag dort selbst wählen)")).toBeInTheDocument();
  });

  it("zeigt freie Zeiten ohne Buchungslink als Text", () => {
    render(
      <FacilitySection
        availability={buildFacilityAvailability({ bookingUrl: undefined })}
        timeZone={TZ}
      />,
    );
    expect(screen.getByText("08:00–22:00")).toHaveAttribute("title", "frei 08:00–22:00");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("erklärt fehlende Daten und kommt ohne Link und Stand aus", () => {
    const availability = buildFacilityAvailability(
      { status: "unsupported", courts: [], bookingUrl: undefined, fetchedAt: undefined },
      { kind: "outdoor", guests: { access: "with-member" } },
    );
    render(<FacilitySection availability={availability} timeZone={TZ} />);

    expect(screen.getByRole("status")).toHaveTextContent(/direkt beim Verein/);
    expect(screen.getByText("Nur mit Mitglied")).toBeInTheDocument();
    expect(screen.getByText("Draußen:")).toBeInTheDocument();
    expect(screen.getByText("Kein Online-Link bekannt")).toBeInTheDocument();
    expect(screen.queryByText(/Stand/)).not.toBeInTheDocument();
  });
});

describe("ClubCard", () => {
  it("zeigt das Vereinslogo, sonst ein Monogramm", () => {
    const { container, rerender } = render(
      <ClubCard
        availability={buildClubAvailability({ logo: "/logos/tc-test.png" })}
        timeZone={TZ}
      />,
    );
    expect(container.querySelector("img")?.getAttribute("src")).toContain("tc-test.png");
    rerender(<ClubCard availability={buildClubAvailability()} timeZone={TZ} />);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("TT")).toBeInTheDocument();
  });

  it("reicht ein SVG-Logo unverändert durch", () => {
    const { container } = render(
      <ClubCard
        availability={buildClubAvailability({ logo: "/logos/tc-test.svg" })}
        timeZone={TZ}
      />,
    );
    expect(container.querySelector("img")?.getAttribute("src")).toBe("/logos/tc-test.svg");
  });

  it("verlinkt den Vereinsnamen und zeigt die Adresse", () => {
    const club = buildClubAvailability({ website: "https://tc.de", address: "Weg 1, Bochum" });
    render(<ClubCard availability={club} timeZone={TZ} />);
    expect(screen.getByRole("link", { name: "TC Test" })).toHaveAttribute("href", "https://tc.de");
    expect(screen.getByText("Weg 1, Bochum")).toBeInTheDocument();
  });

  it("zeigt ohne Website und Adresse Namen und Stadtteil", () => {
    render(<ClubCard availability={buildClubAvailability()} timeZone={TZ} />);
    expect(screen.getByRole("heading", { level: 2, name: "TC Test" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "TC Test" })).not.toBeInTheDocument();
    expect(screen.getByText("Mitte")).toBeInTheDocument();
  });
});

describe("FilterBar", () => {
  it("ist ein GET-Formular mit den aktuellen Filterwerten", () => {
    const query = {
      ...defaultQuery(today),
      date: "2027-01-09",
      fromHour: 18,
      toHour: 21,
      kind: "indoor" as const,
    };
    render(<FilterBar query={query} today={today} />);

    const form = screen.getByRole("form", { name: "Filter" });
    expect(form).toHaveAttribute("method", "get");
    expect(screen.getByLabelText("Tag")).toHaveValue("2027-01-09");
    expect(screen.getByLabelText("Von")).toHaveValue("18");
    expect(screen.getByLabelText("Bis")).toHaveValue("21");
    expect(screen.getByLabelText("Mindestens")).toHaveValue("60");
    expect(screen.getByLabelText("Buchbar für")).toHaveValue("only");
    expect(screen.getByRole("radio", { name: "Halle" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Alle" })).not.toBeChecked();
    expect(within(screen.getByLabelText("Tag")).getAllByRole("option")).toHaveLength(15);
  });
});

describe("AvailabilityView", () => {
  const query = defaultQuery(today);

  it("fasst die Ergebnisse zusammen und listet die Vereine", () => {
    const day = buildDay([
      buildClubAvailability({ id: "a", name: "A-Club" }),
      buildClubAvailability({ id: "b", name: "B-Club" }, [
        buildFacilityAvailability({ status: "off-season", courts: [] }),
      ]),
    ]);
    render(<AvailabilityView day={day} query={query} today={today} timeZone={TZ} />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Freie Tennisplätze in Bochum",
    );
    expect(screen.getByText("1 freie Zeitfenster bei 1 Verein")).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(2);
  });

  it("nutzt den Plural bei mehreren Vereinen", () => {
    const day = buildDay([buildClubAvailability({ id: "a" }), buildClubAvailability({ id: "b" })]);
    render(<AvailabilityView day={day} query={query} today={today} timeZone={TZ} />);
    expect(screen.getByText("2 freie Zeitfenster bei 2 Vereinen")).toBeInTheDocument();
  });

  it("zeigt einen Hinweis, wenn nichts passt", () => {
    render(<AvailabilityView day={buildDay([])} query={query} today={today} timeZone={TZ} />);
    expect(screen.getByText("Keine freien Zeitfenster für diese Auswahl.")).toBeInTheDocument();
    expect(screen.getByText(/Keine Anlage passt zu den Filtern/)).toBeInTheDocument();
  });

  it("navigiert zwischen Tagen und deaktiviert den Vortag von heute", () => {
    render(<AvailabilityView day={buildDay()} query={query} today={today} timeZone={TZ} />);
    const nav = screen.getByRole("navigation", { name: "Tag wechseln" });
    expect(within(nav).getByText("Heute")).toBeInTheDocument();
    expect(within(nav).getByText("Do., 07.01.2027")).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: /Vortag/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    const next = within(nav).getByRole("link", { name: /Folgetag/ });
    expect(next).toHaveAttribute("href", "/?date=2027-01-08");
    expect(next).toHaveAttribute("aria-disabled", "false");
  });

  it("deaktiviert den Folgetag am Ende des Zeitraums und behält Filter in Links", () => {
    const last = { ...query, date: "2027-01-21", kind: "outdoor" as const };
    render(<AvailabilityView day={buildDay()} query={last} today={today} timeZone={TZ} />);
    // Weiter entfernte Tage stehen nur einmal als Datum da.
    const nav = screen.getByRole("navigation", { name: "Tag wechseln" });
    expect(within(nav).getAllByText("Do., 21.01.2027")).toHaveLength(1);
    expect(screen.getByRole("link", { name: /Folgetag/ })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("link", { name: /Vortag/ })).toHaveAttribute(
      "href",
      "/?date=2027-01-20&kind=outdoor",
    );
  });
});
