import type { AvailabilityService } from "@/server/availability-service";
import { buildClub, buildDay, buildFacility, buildRegistry } from "@/testing/builders";
import WeekPage from "./page";

const getDay = vi.fn();
const prefetchDays = vi.fn();
const fakeService = {
  today: () => "2027-01-07",
  getDay,
  prefetchDays,
  hasLiveData: (facility: { kind: string }) => facility.kind === "indoor",
  registry: buildRegistry([
    buildClub({ id: "a", name: "Alpha", geo: { lat: 51.5, lon: 7.3 } }),
    buildClub({ id: "c", name: "Gamma", geo: { lat: 51.48, lon: 7.22 } }),
    buildClub({ id: "b", name: "Beta", facilities: [buildFacility({ kind: "outdoor" })] }),
  ]),
} as unknown as AvailabilityService;

vi.mock("@/server/container", () => ({ getAvailabilityService: () => fakeService }));

const cookieJar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieJar.has(name) ? { name, value: cookieJar.get(name)! } : undefined,
  }),
}));

beforeEach(() => cookieJar.clear());

describe("/woche", () => {
  it("lädt vor und fragt jeden Tag bis +14 einzeln an", async () => {
    getDay.mockResolvedValue(buildDay());
    prefetchDays.mockResolvedValue(undefined);
    const element = await WeekPage({ searchParams: Promise.resolve({ from: "18", to: "20" }) });

    expect(prefetchDays).toHaveBeenCalledOnce();
    const dates = prefetchDays.mock.calls[0]![0] as string[];
    expect(dates).toHaveLength(15);
    expect(dates[0]).toBe("2027-01-07");
    expect(getDay.mock.calls.map((call) => call[0])).toEqual(dates);
    expect(element.props.query).toMatchObject({ fromHour: 18, toHour: 20 });
    expect(element.props.clubs.map((club: { id: string }) => club.id)).toEqual(["a", "c"]);
    expect(element.props.withoutData.map((club: { id: string }) => club.id)).toEqual(["b"]);
    expect(element.props.children).toHaveLength(15);
    expect(element.props.favorites).toEqual(new Set());
  });

  it("sortiert die Spalten mit Startpunkt nach Entfernung", async () => {
    getDay.mockResolvedValue(buildDay());
    prefetchDays.mockResolvedValue(undefined);
    cookieJar.set("startpunkt", "pos:51.48,7.22");
    const element = await WeekPage({ searchParams: Promise.resolve({ sort: "distance" }) });
    expect(element.props.clubs.map((club: { id: string }) => club.id)).toEqual(["c", "a"]);
    expect(element.props.location.start).toMatchObject({ label: "Mein Standort" });
  });

  it("zeigt mit fav=only nur Favoriten", async () => {
    getDay.mockResolvedValue(buildDay());
    prefetchDays.mockResolvedValue(undefined);
    cookieJar.set("favoriten", "b");
    const element = await WeekPage({ searchParams: Promise.resolve({ fav: "only" }) });
    expect(element.props.clubs).toEqual([]);
    expect(element.props.withoutData.map((club: { id: string }) => club.id)).toEqual(["b"]);
    expect(element.props.favorites).toEqual(new Set(["b"]));
  });
});
