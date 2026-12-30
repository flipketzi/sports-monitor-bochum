// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { accessToken, WRONG_PASSWORD_DELAY_MS } from "@/server/access";
import { loginAction } from "./actions";
import LoginPage, { metadata } from "./page";

const cookieJar = new Map<string, string>();
const setCookie = vi.fn((name: string, value: string) => cookieJar.set(name, value));
const requestHeaders = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieJar.has(name) ? { name, value: cookieJar.get(name)! } : undefined,
    set: setCookie,
  }),
  headers: async () => ({ get: (name: string) => requestHeaders.get(name) ?? null }),
}));

const redirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT ${url}`);
});
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }));

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

beforeEach(() => {
  cookieJar.clear();
  requestHeaders.clear();
  setCookie.mockClear();
  redirect.mockClear();
  vi.stubEnv("SPORTS_MONITOR_PASSWORD", "vorhand");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("loginAction", () => {
  it("setzt bei richtigem Passwort das Zugangs-Cookie (400 Tage) und springt zum Ziel", async () => {
    await expect(loginAction(form({ passwort: "vorhand", weiter: "/woche" }))).rejects.toThrow(
      "NEXT_REDIRECT /woche",
    );
    expect(cookieJar.get("zugang")).toBe(await accessToken("vorhand"));
    expect(setCookie).toHaveBeenCalledWith(
      "zugang",
      expect.any(String),
      expect.objectContaining({
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        maxAge: 400 * 24 * 60 * 60,
        secure: false,
      }),
    );
  });

  it("setzt das Cookie hinter einem HTTPS-Proxy nur für HTTPS", async () => {
    requestHeaders.set("x-forwarded-proto", "https");
    await expect(loginAction(form({ passwort: "vorhand" }))).rejects.toThrow("NEXT_REDIRECT /");
    expect(setCookie).toHaveBeenCalledWith(
      "zugang",
      expect.any(String),
      expect.objectContaining({ secure: true }),
    );
  });

  it("wartet bei falschem Passwort und zeigt die Maske mit Fehler erneut", async () => {
    vi.useFakeTimers();
    const result = loginAction(form({ passwort: "rueckhand", weiter: "/woche?from=18" }));
    const assertion = expect(result).rejects.toThrow(
      "NEXT_REDIRECT /login?fehler=1&weiter=%2Fwoche%3Ffrom%3D18",
    );
    // Erst nach dem (echten) Hash-Vergleich steht der Bremse-Timer.
    await vi.waitFor(() => expect(vi.getTimerCount()).toBe(1), { interval: 1 });
    await vi.advanceTimersByTimeAsync(WRONG_PASSWORD_DELAY_MS / 2);
    expect(redirect).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(WRONG_PASSWORD_DELAY_MS / 2);
    await assertion;
    expect(setCookie).not.toHaveBeenCalled();
  });

  it("lehnt fehlende Eingabe, fremde Ziele und fehlendes Passwort ab", async () => {
    vi.useFakeTimers();
    const missing = expect(loginAction(form({ weiter: "https://evil.example" }))).rejects.toThrow(
      "NEXT_REDIRECT /login?fehler=1",
    );
    await vi.advanceTimersByTimeAsync(WRONG_PASSWORD_DELAY_MS);
    await missing;

    vi.stubEnv("SPORTS_MONITOR_PASSWORD", "");
    const unconfigured = expect(loginAction(form({ passwort: "" }))).rejects.toThrow(
      "NEXT_REDIRECT /login?fehler=1",
    );
    await vi.advanceTimersByTimeAsync(WRONG_PASSWORD_DELAY_MS);
    await unconfigured;
    expect(setCookie).not.toHaveBeenCalled();
  });
});

describe("/login", () => {
  it("hat einen eigenen Titel", () => {
    expect(metadata.title).toBe("Passwort – Tennis Bochum");
  });

  it("zeigt die Maske mit Rücksprungziel und Fehlermeldung", async () => {
    render(await LoginPage({ searchParams: Promise.resolve({ weiter: "/woche", fehler: "1" }) }));
    expect(screen.getByLabelText("Passwort")).toHaveAttribute("type", "password");
    expect(screen.getByRole("alert")).toHaveTextContent("Das Passwort stimmt nicht");
    expect(document.querySelector('input[name="weiter"]')).toHaveValue("/woche");
  });

  it("leitet bereits entsperrte Browser direkt weiter", async () => {
    cookieJar.set("zugang", await accessToken("vorhand"));
    await expect(
      LoginPage({ searchParams: Promise.resolve({ weiter: "//evil.example" }) }),
    ).rejects.toThrow("NEXT_REDIRECT /");
  });

  it("weist auf ein fehlendes Passwort hin", async () => {
    vi.stubEnv("SPORTS_MONITOR_PASSWORD", "");
    render(await LoginPage({ searchParams: Promise.resolve({}) }));
    expect(screen.getByRole("alert")).toHaveTextContent("noch kein Passwort eingerichtet");
    expect(screen.queryByLabelText("Passwort")).not.toBeInTheDocument();
  });
});
