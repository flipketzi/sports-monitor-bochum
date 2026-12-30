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

vi.mock("@/server/container", () => ({ getAvailabilityService: () => fakeService }));

const day = buildDay([
  buildClubAvailability({ id: "halle", name: "Hallenclub" }, [buildFacilityAvailability()]),
  buildClubAvailability({ id: "draussen", name: "Freiluftclub" }, [
    buildFacilityAvailability({}, { kind: "outdoor", id: "aussen" }),
  ]),
]);

beforeEach(() => {
  getDay.mockReset().mockResolvedValue(day);
});

describe("Startseite", () => {
  it("rendert die gefilterte Übersicht für den angefragten Tag", async () => {
    render(await Home({ searchParams: Promise.resolve({ date: "2027-01-08", kind: "outdoor" }) }));
    expect(getDay).toHaveBeenCalledWith("2027-01-08");
    expect(screen.getByRole("heading", { name: "Freiluftclub" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Hallenclub" })).not.toBeInTheDocument();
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
