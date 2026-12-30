import type { AvailabilityService } from "@/server/availability-service";
import { buildClub, buildRegistry } from "@/testing/builders";
import { toggleFavoriteAction } from "./actions";

const fakeService = {
  registry: buildRegistry([buildClub({ id: "tc-a" }), buildClub({ id: "tc-b" })]),
} as unknown as AvailabilityService;
vi.mock("@/server/container", () => ({ getAvailabilityService: () => fakeService }));
vi.mock("@/server/require-access", () => ({ requireAccess: () => requireAccess() }));
const requireAccess = vi.fn(async () => {});

const cookieJar = new Map<string, string>();
const setCookie = vi.fn((name: string, value: string) => cookieJar.set(name, value));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieJar.has(name) ? { name, value: cookieJar.get(name)! } : undefined,
    set: setCookie,
  }),
}));
const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePath(...args),
}));

beforeEach(() => {
  cookieJar.clear();
  setCookie.mockClear();
  revalidatePath.mockClear();
});

describe("toggleFavoriteAction", () => {
  it("bricht ohne Zugang ab, bevor etwas passiert", async () => {
    requireAccess.mockRejectedValueOnce(new Error("Kein Zugang"));
    await expect(toggleFavoriteAction("tc-a")).rejects.toThrow("Kein Zugang");
    expect(setCookie).not.toHaveBeenCalled();
  });

  it("nimmt Vereine auf und entfernt sie wieder (Cookie, ein Jahr, nur HTTP)", async () => {
    await toggleFavoriteAction("tc-b");
    await toggleFavoriteAction("tc-a");
    expect(cookieJar.get("favoriten")).toBe("tc-a,tc-b");
    expect(setCookie).toHaveBeenLastCalledWith(
      "favoriten",
      "tc-a,tc-b",
      expect.objectContaining({ path: "/", httpOnly: true, sameSite: "lax", maxAge: 31536000 }),
    );
    await toggleFavoriteAction("tc-b");
    expect(cookieJar.get("favoriten")).toBe("tc-a");
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("ignoriert unbekannte Vereine", async () => {
    await toggleFavoriteAction("gibts-nicht");
    expect(setCookie).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
