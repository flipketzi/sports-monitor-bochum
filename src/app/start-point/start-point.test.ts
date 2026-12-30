import type { AvailabilityService } from "@/server/availability-service";
import { buildRegistry } from "@/testing/builders";
import { setStartPointAction } from "./actions";

const fakeService = {
  registry: { ...buildRegistry(), places: [{ id: "mitte", name: "Mitte", lat: 51.48, lon: 7.22 }] },
} as unknown as AvailabilityService;
vi.mock("@/server/container", () => ({ getAvailabilityService: () => fakeService }));
vi.mock("@/server/require-access", () => ({ requireAccess: () => requireAccess() }));
const requireAccess = vi.fn(async () => {});

const setCookie = vi.fn();
const deleteCookie = vi.fn();
vi.mock("next/headers", () => ({
  cookies: async () => ({ set: setCookie, delete: deleteCookie }),
}));
const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePath(...args),
}));

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

beforeEach(() => {
  setCookie.mockClear();
  deleteCookie.mockClear();
  revalidatePath.mockClear();
});

describe("setStartPointAction", () => {
  it("bricht ohne Zugang ab, bevor etwas passiert", async () => {
    requireAccess.mockRejectedValueOnce(new Error("Kein Zugang"));
    await expect(setStartPointAction(form({ clear: "1" }))).rejects.toThrow("Kein Zugang");
    expect(deleteCookie).not.toHaveBeenCalled();
  });

  it("merkt sich einen bekannten Stadtteil", async () => {
    await setStartPointAction(form({ place: "mitte" }));
    expect(setCookie).toHaveBeenCalledWith(
      "startpunkt",
      "place:mitte",
      expect.objectContaining({ path: "/", httpOnly: true, sameSite: "lax" }),
    );
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("merkt sich den eigenen Standort gerundet", async () => {
    await setStartPointAction(form({ lat: "51.456789", lon: "7.212345" }));
    expect(setCookie).toHaveBeenCalledWith("startpunkt", "pos:51.457,7.212", expect.any(Object));
  });

  it("entfernt den Startpunkt", async () => {
    await setStartPointAction(form({ clear: "1" }));
    expect(deleteCookie).toHaveBeenCalledWith("startpunkt");
    expect(setCookie).not.toHaveBeenCalled();
  });

  it("ignoriert unbekannte Stadtteile und ungültige Positionen", async () => {
    await setStartPointAction(form({ place: "mond" }));
    await setStartPointAction(form({ lat: "999", lon: "7" }));
    expect(setCookie).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
