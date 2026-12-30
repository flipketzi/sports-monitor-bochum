import { accessToken } from "./access";
import { requireAccess } from "./require-access";

const cookieJar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieJar.has(name) ? { name, value: cookieJar.get(name)! } : undefined,
  }),
}));

beforeEach(() => {
  cookieJar.clear();
  vi.stubEnv("SPORTS_MONITOR_PASSWORD", "vorhand");
});
afterEach(() => vi.unstubAllEnvs());

describe("requireAccess", () => {
  it("lässt Browser mit gültigem Zugangs-Cookie durch", async () => {
    cookieJar.set("zugang", await accessToken("vorhand"));
    await expect(requireAccess()).resolves.toBeUndefined();
  });

  it("bricht ohne oder mit veraltetem Cookie ab", async () => {
    await expect(requireAccess()).rejects.toThrow("Kein Zugang");
    cookieJar.set("zugang", await accessToken("altes-passwort"));
    await expect(requireAccess()).rejects.toThrow("Kein Zugang");
  });
});
