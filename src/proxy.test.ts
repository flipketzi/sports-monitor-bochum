import { NextRequest } from "next/server";
import { accessToken } from "@/server/access";
import { config, proxy } from "./proxy";

const request = (path: string, cookie?: string) =>
  new NextRequest(`http://localhost:3000${path}`, {
    headers: cookie ? { cookie: `zugang=${cookie}` } : {},
  });

beforeEach(() => vi.stubEnv("SPORTS_MONITOR_PASSWORD", "vorhand"));
afterEach(() => vi.unstubAllEnvs());

describe("proxy", () => {
  it("lässt Anfragen mit gültigem Cookie durch", async () => {
    const response = await proxy(request("/woche", await accessToken("vorhand")));
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("schickt Seiten ohne Zugang zur Login-Seite und merkt sich das Ziel", async () => {
    const response = await proxy(request("/woche?from=18"));
    expect(response.status).toBe(303);
    const location = new URL(response.headers.get("location")!);
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("weiter")).toBe("/woche?from=18");
  });

  it("leitet die Startseite ohne Rücksprungziel um", async () => {
    const response = await proxy(request("/", await accessToken("falsch")));
    expect(response.headers.get("location")).toBe("http://localhost:3000/login");
  });

  it("antwortet der API mit 401 statt umzuleiten", async () => {
    const response = await proxy(request("/api/availability"));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Passwort erforderlich" });
  });

  it("lässt die Login-Seite selbst immer durch", async () => {
    const response = await proxy(request("/login?weiter=/woche"));
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("sperrt alles, wenn kein Passwort eingerichtet ist", async () => {
    vi.stubEnv("SPORTS_MONITOR_PASSWORD", "");
    const response = await proxy(request("/", await accessToken("")));
    expect(response.status).toBe(303);
  });

  it("nimmt nur Build-Dateien und Logos vom Schutz aus", () => {
    const pattern = new RegExp(`^${config.matcher[0]}$`);
    for (const open of ["/_next/static/chunk.js", "/_next/image", "/favicon.ico", "/logos/a.png"]) {
      expect(pattern.test(open), open).toBe(false);
    }
    for (const guarded of ["/", "/woche", "/api/availability", "/verein/tc-a", "/status"]) {
      expect(pattern.test(guarded), guarded).toBe(true);
    }
  });
});
