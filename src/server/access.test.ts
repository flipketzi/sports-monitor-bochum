import {
  accessToken,
  configuredPassword,
  hasAccess,
  passwordMatches,
  safeNextPath,
} from "./access";

describe("configuredPassword", () => {
  it("liest SPORTS_MONITOR_PASSWORD und ignoriert Leerraum", () => {
    expect(configuredPassword({ SPORTS_MONITOR_PASSWORD: "  vorhand " })).toBe("vorhand");
    expect(configuredPassword({ SPORTS_MONITOR_PASSWORD: "   " })).toBeUndefined();
    expect(configuredPassword({})).toBeUndefined();
  });
});

describe("accessToken", () => {
  it("ist deterministisch, enthält nicht das Passwort und hängt vom Passwort ab", async () => {
    const token = await accessToken("vorhand");
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    expect(token).not.toContain("vorhand");
    expect(await accessToken("vorhand")).toBe(token);
    expect(await accessToken("rueckhand")).not.toBe(token);
  });
});

describe("hasAccess", () => {
  it("akzeptiert nur das Token des aktuellen Passworts", async () => {
    const token = await accessToken("vorhand");
    expect(await hasAccess(token, "vorhand")).toBe(true);
    expect(await hasAccess(token, "neues-passwort")).toBe(false);
    expect(await hasAccess("vorhand", "vorhand")).toBe(false);
    expect(await hasAccess(token.replace(/.$/, "x"), "vorhand")).toBe(false);
    expect(await hasAccess(undefined, "vorhand")).toBe(false);
  });

  it("bleibt ohne konfiguriertes Passwort gesperrt", async () => {
    expect(await hasAccess(await accessToken(""), undefined)).toBe(false);
  });
});

describe("passwordMatches", () => {
  it("vergleicht die Eingabe mit dem Passwort", async () => {
    expect(await passwordMatches("vorhand", "vorhand")).toBe(true);
    expect(await passwordMatches("Vorhand", "vorhand")).toBe(false);
    expect(await passwordMatches("", "vorhand")).toBe(false);
    expect(await passwordMatches("", undefined)).toBe(false);
  });
});

describe("safeNextPath", () => {
  it("lässt nur Pfade dieser App zu", () => {
    expect(safeNextPath("/woche?from=18")).toBe("/woche?from=18");
    expect(safeNextPath("/verein/tc-a")).toBe("/verein/tc-a");
    for (const unsafe of ["https://evil.example", "//evil.example", "/\\evil.example", "woche"]) {
      expect(safeNextPath(unsafe)).toBe("/");
    }
    expect(safeNextPath("/login?weiter=/x")).toBe("/");
    expect(safeNextPath(null)).toBe("/");
    expect(safeNextPath(["/woche"])).toBe("/");
  });
});
