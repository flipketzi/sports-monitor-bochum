import type { AvailabilityService } from "@/server/availability-service";
import { buildClub, buildClubAvailability, buildDay, buildRegistry } from "@/testing/builders";
import ClubPage, { generateMetadata } from "./page";

const getDay = vi.fn();
const prefetchDays = vi.fn();
const fakeService = {
  today: () => "2027-01-07",
  getDay,
  prefetchDays,
  registry: buildRegistry([buildClub({ id: "tc", name: "TC Test" })]),
} as unknown as AvailabilityService;

const forDay = vi.fn(async () => [{ start: 18 * 60, probability: 80, mm: 1 }]);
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

const notFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
vi.mock("next/navigation", () => ({ notFound: () => notFound() }));

const props = (id: string, search: Record<string, string> = {}) => ({
  params: Promise.resolve({ id }),
  searchParams: Promise.resolve(search),
});

describe("/verein/[id]", () => {
  it("setzt den Titel bzw. meldet unbekannte Vereine", async () => {
    await expect(generateMetadata(props("tc"))).resolves.toEqual({
      title: "TC Test – Tennis Bochum",
    });
    await expect(generateMetadata(props("gibts-nicht"))).resolves.toEqual({
      title: "Verein nicht gefunden",
    });
    await expect(ClubPage(props("gibts-nicht"))).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("lädt nur diesen Verein, ohne Platzart- und Gastfilter, für 15 Tage", async () => {
    getDay.mockResolvedValue(buildDay([buildClubAvailability({ id: "tc", name: "TC Test" })]));
    const element = await ClubPage(
      props("tc", { date: "2027-01-08", kind: "indoor", guests: "yes" }),
    );

    const scope = { clubIds: ["tc"] };
    expect(prefetchDays).toHaveBeenCalledWith(expect.any(Array), scope);
    expect(prefetchDays.mock.calls[0]![0]).toHaveLength(15);
    expect(getDay).toHaveBeenNthCalledWith(1, "2027-01-08", scope);
    expect(getDay).toHaveBeenCalledTimes(16);
    expect(element.props.query).toMatchObject({ date: "2027-01-08", kind: "all", guests: "all" });
    expect(element.props.day.club.id).toBe("tc");
    expect(element.props.children).toHaveLength(15);
    expect(element.props.favorites.favorites).toEqual(new Set());
    expect(forDay).toHaveBeenCalledWith("2027-01-08");
    expect(element.props.rain).toHaveLength(1);
  });
});
