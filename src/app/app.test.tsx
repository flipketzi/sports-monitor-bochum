// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import type { AvailabilityService } from "@/server/availability-service";
import {
  buildClubAvailability,
  buildDay,
  buildFacilityAvailability,
  buildRegistry,
} from "@/testing/builders";
import { GET } from "./api/availability/route";
import Home from "./page";

const getDay = vi.fn();
const fakeService = {
  today: () => "2027-01-07",
  getDay,
  registry: buildRegistry(),
} as unknown as AvailabilityService;

const forDay = vi.fn();
vi.mock("@/server/container", () => ({
  getAvailabilityService: () => fakeService,
  getRainForecast: () => ({ forDay }),
}));

const cookieJar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieJar.has(name) ? { name, value: cookieJar.get(name)! } : undefined,
  }),
}));

const day = buildDay([
  buildClubAvailability({ id: "halle", name: "Hallenclub", geo: { lat: 51.5, lon: 7.3 } }, [
    buildFacilityAvailability(),
  ]),
  buildClubAvailability({ id: "draussen", name: "Freiluftclub", geo: { lat: 51.48, lon: 7.22 } }, [
    buildFacilityAvailability({}, { kind: "outdoor", id: "aussen" }),
  ]),
]);

beforeEach(() => {
  getDay.mockReset().mockResolvedValue(day);
  forDay.mockReset().mockResolvedValue(undefined);
  cookieJar.clear();
});

describe("Startseite", () => {
  it("rendert die gefilterte Übersicht für den angefragten Tag", async () => {
    render(await Home({ searchParams: Promise.resolve({ date: "2027-01-08", kind: "outdoor" }) }));
    expect(getDay).toHaveBeenCalledWith("2027-01-08");
    expect(screen.getByRole("heading", { name: "Freiluftclub" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Hallenclub" })).not.toBeInTheDocument();
  });

  it("stellt Favoriten aus dem Cookie nach vorn und filtert mit fav=only", async () => {
    cookieJar.set("favoriten", "draussen");
    const { unmount } = render(await Home({ searchParams: Promise.resolve({}) }));
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Freiluftclub",
      "Hallenclub",
    ]);
    expect(screen.getByRole("button", { name: "Freiluftclub als Favorit" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("link", { name: /Nur Favoriten \(1\)/ })).toHaveAttribute(
      "href",
      "/?fav=only",
    );
    unmount();

    render(await Home({ searchParams: Promise.resolve({ fav: "only" }) }));
    expect(screen.getAllByRole("article")).toHaveLength(1);
  });

  it("sortiert mit Startpunkt aus dem Cookie nach Entfernung", async () => {
    cookieJar.set("startpunkt", "pos:51.48,7.22");
    render(await Home({ searchParams: Promise.resolve({ sort: "distance" }) }));
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Freiluftclub",
      "Hallenclub",
    ]);
    expect(screen.getByText("Mein Standort", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("ca. 100 m")).toBeInTheDocument();
  });

  it("zeigt die Regenvorhersage nur bei Freiplätzen", async () => {
    forDay.mockResolvedValue([{ start: 17 * 60, probability: 80, mm: 1.2 }]);
    render(await Home({ searchParams: Promise.resolve({ date: "2027-01-08" }) }));
    expect(forDay).toHaveBeenCalledWith("2027-01-08");
    expect(screen.getAllByText("Regenrisiko")).toHaveLength(1);
    expect(screen.getByText("17:00–18:00 Uhr (bis 80 %)")).toBeInTheDocument();
  });

  it("fällt bei ungültigen Parametern auf heute zurück", async () => {
    render(await Home({ searchParams: Promise.resolve({ date: "kaputt" }) }));
    expect(getDay).toHaveBeenCalledWith("2027-01-07");
    expect(screen.getAllByRole("article")).toHaveLength(2);
  });
});

describe("GET /api/availability", () => {
  const call = (search: string) => GET(new Request(`http://localhost/api/availability${search}`));

  it("liefert die gefilterte Tagesübersicht als JSON", async () => {
    const response = await call("?date=2027-01-09&kind=indoor");
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const body = await response.json();
    expect(getDay).toHaveBeenCalledWith("2027-01-09");
    expect(body.query).toMatchObject({ date: "2027-01-09", kind: "indoor" });
    expect(body.clubs.map((c: { club: { id: string } }) => c.club.id)).toEqual(["halle"]);
  });

  it("nimmt ohne Datum den heutigen Tag", async () => {
    await call("");
    expect(getDay).toHaveBeenCalledWith("2027-01-07");
  });

  it.each(["?date=gestern", "?date=2027-01-06", "?date=2027-01-22"])(
    "antwortet mit 400 bei %s",
    async (search) => {
      const response = await call(search);
      expect(response.status).toBe(400);
      expect((await response.json()).error).toMatch(/YYYY-MM-DD/);
      expect(getDay).not.toHaveBeenCalled();
    },
  );
});
