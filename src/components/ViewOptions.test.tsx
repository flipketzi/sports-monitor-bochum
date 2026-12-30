// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { defaultQuery } from "@/domain/query";
import { LocateButton } from "./LocateButton";
import { ViewOptions } from "./ViewOptions";

const today = "2027-01-07";
const query = defaultQuery(today);
const places = [
  { id: "mitte", name: "Innenstadt", lat: 51.48, lon: 7.22 },
  { id: "laer", name: "Laer", lat: 51.47, lon: 7.27 },
];
const setStart = vi.fn(async () => undefined);

describe("ViewOptions", () => {
  it("zeigt nur den Favoriten-Umschalter ohne Standortsteuerung", () => {
    render(<ViewOptions query={query} today={today} path="/" favorites={new Set(["a"])} />);
    expect(screen.getByRole("link", { name: "Nur Favoriten (1)" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Sortierung" })).not.toBeInTheDocument();
  });

  it("sperrt „Nächste zuerst“, solange kein Startpunkt gesetzt ist", () => {
    render(
      <ViewOptions
        query={{ ...query, sort: "distance" }}
        today={today}
        path="/woche"
        location={{ places, setStart }}
        freeSortLabel="Alphabetisch"
      />,
    );
    const sort = screen.getByRole("navigation", { name: "Sortierung" });
    expect(within(sort).getByRole("link", { name: "Alphabetisch" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    const distance = within(sort).getByRole("link", { name: "Nächste zuerst" });
    expect(distance).toHaveAttribute("aria-disabled", "true");
    expect(distance).toHaveAttribute("title", "Erst einen Startpunkt wählen");
    expect(screen.getByText("nicht gesetzt")).toBeInTheDocument();
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Stadtteil wählen",
      "Innenstadt",
      "Laer",
    ]);
    expect(screen.queryByRole("button", { name: "Startpunkt entfernen" })).not.toBeInTheDocument();
  });

  it("sortiert mit Startpunkt nach Entfernung und bietet „entfernen“", () => {
    render(
      <ViewOptions
        query={{ ...query, sort: "distance" }}
        today={today}
        path="/"
        location={{ places, setStart, start: { lat: 51.47, lon: 7.27, label: "Laer" } }}
      />,
    );
    const distance = screen.getByRole("link", { name: "Nächste zuerst" });
    expect(distance).toHaveAttribute("aria-current", "true");
    expect(distance).toHaveAttribute("href", "/?sort=distance");
    expect(distance).not.toHaveAttribute("aria-disabled");
    expect(screen.getByRole("link", { name: "Meiste freie Zeit" })).toHaveAttribute("href", "/");
    expect(screen.getByText("Laer", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Startpunkt entfernen" })).toBeInTheDocument();
  });
});

describe("ViewOptions – Preis", () => {
  it("bietet die Preissortierung nur, wenn gewünscht", () => {
    const { unmount } = render(
      <ViewOptions query={{ ...query, sort: "price" }} today={today} path="/" priceSort />,
    );
    expect(screen.getByRole("link", { name: "Günstigste zuerst" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(screen.getByRole("link", { name: "Günstigste zuerst" })).toHaveAttribute(
      "href",
      "/?sort=price",
    );
    unmount();

    render(
      <ViewOptions
        query={{ ...query, sort: "price" }}
        today={today}
        path="/woche"
        location={{ places, setStart }}
      />,
    );
    expect(screen.queryByRole("link", { name: "Günstigste zuerst" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Meiste freie Zeit" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });
});

describe("LocateButton", () => {
  const original = Object.getOwnPropertyDescriptor(navigator, "geolocation");
  afterEach(() => {
    if (original) Object.defineProperty(navigator, "geolocation", original);
    else delete (navigator as { geolocation?: unknown }).geolocation;
    setStart.mockClear();
  });

  function mockGeolocation(getCurrentPosition: Geolocation["getCurrentPosition"]) {
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition },
    });
  }

  it("übergibt die Position des Browsers an die Server-Aktion", async () => {
    mockGeolocation((success) =>
      success({ coords: { latitude: 51.4567, longitude: 7.2123 } } as GeolocationPosition),
    );
    render(<LocateButton setStart={setStart} />);
    await act(async () => fireEvent.click(screen.getByRole("button")));
    const form = (setStart.mock.calls[0] as unknown as [FormData])[0];
    expect(form.get("lat")).toBe("51.4567");
    expect(form.get("lon")).toBe("7.2123");
  });

  it("meldet einen verweigerten Standort", () => {
    mockGeolocation((_success, failure) => failure?.({} as GeolocationPositionError));
    render(<LocateButton setStart={setStart} />);
    fireEvent.click(screen.getByRole("button", { name: "Meinen Standort verwenden" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Standort nicht verfügbar");
    expect(setStart).not.toHaveBeenCalled();
  });

  it("meldet Browser ohne Standortbestimmung", () => {
    delete (navigator as { geolocation?: unknown }).geolocation;
    render(<LocateButton setStart={setStart} />);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("alert")).toHaveTextContent("kann den Standort nicht bestimmen");
  });
});
