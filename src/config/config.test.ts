import { existsSync } from "node:fs";
import { join } from "node:path";
import { clubSchema } from "./schema";
import { buildClub, buildFacility, buildRegistry } from "@/testing/builders";
import { loadRegistry, parseRegistry } from "./registry";
import { isInSeason } from "./season";
import { facilitySchema } from "./schema";

describe("Vereinsregister data/clubs/bochum.json", () => {
  it("ist gültig", () => {
    const registry = loadRegistry();
    expect(registry.city).toBe("Bochum");
    expect(registry.clubs.length).toBeGreaterThan(10);
  });

  it("wird nur einmal geparst", () => {
    expect(loadRegistry()).toBe(loadRegistry());
  });

  it("enthält Halle und Freiplätze", () => {
    const kinds = new Set(loadRegistry().clubs.flatMap((c) => c.facilities.map((f) => f.kind)));
    expect(kinds).toEqual(new Set(["indoor", "outdoor"]));
  });

  it("hinterlegt für jede Freiplatz-Facility mit Live-Abfrage eine Saison", () => {
    // Anbieter zeigen Freiplätze im Winter oft als „frei“ an – ohne Saison wäre das falsch.
    // Ausnahme nur für ganzjährig bespielbare Plätze (bewusst hier gelistet).
    const yearRound = ["tc-freigrafendamm/allwetter"];
    const outdoorWithoutSeason = loadRegistry()
      .clubs.flatMap((club) => club.facilities.map((facility) => ({ club, facility })))
      .filter(
        ({ facility }) => facility.kind === "outdoor" && facility.source.provider !== "manual",
      )
      .filter(({ facility }) => !facility.season)
      .map(({ club, facility }) => `${club.id}/${facility.id}`)
      .filter((id) => !yearRound.includes(id));
    expect(outdoorWithoutSeason).toEqual([]);
  });

  it("kennt für jeden Verein Adresse und Lage innerhalb Bochums", () => {
    for (const club of loadRegistry().clubs) {
      expect(club.address, club.id).toMatch(/\b4\d{4} Bochum$/);
      expect(club.geo?.lat, club.id).toBeGreaterThan(51.4);
      expect(club.geo?.lat, club.id).toBeLessThan(51.54);
      expect(club.geo?.lon, club.id).toBeGreaterThan(7.1);
      expect(club.geo?.lon, club.id).toBeLessThan(7.35);
    }
  });

  it("bietet Stadtteile als Startpunkte", () => {
    const places = loadRegistry().places;
    expect(places.length).toBeGreaterThan(20);
    expect(places.map((place) => place.name)).toContain("Innenstadt");
  });

  it("verweist nur auf vorhandene Logo-Dateien", () => {
    const missing = loadRegistry()
      .clubs.flatMap((club) => (club.logo ? [club.logo] : []))
      .filter((logo) => !existsSync(join(process.cwd(), "public", logo)));
    expect(missing).toEqual([]);
  });

  it("nutzt für Live-Quellen nur angebundene Anbieter", () => {
    const providers = new Set(
      loadRegistry().clubs.flatMap((club) => club.facilities.map((f) => f.source.provider)),
    );
    expect(providers).toContain("ebusy");
    expect(providers).toContain("bookandplay");
    expect(providers).toContain("activecourt");
  });
});

describe("parseRegistry", () => {
  it("akzeptiert ein minimales Register", () => {
    expect(parseRegistry(buildRegistry())).toEqual(buildRegistry());
  });

  it("meldet doppelte Vereins- und Facility-IDs", () => {
    const club = buildClub({ facilities: [buildFacility(), buildFacility()] });
    expect(() => parseRegistry(buildRegistry([club, club]), "test.json")).toThrow(
      /test\.json[\s\S]*Doppelte Vereins-ID: test-club[\s\S]*Doppelte Facility-ID "halle"/,
    );
  });

  it("meldet doppelte Startpunkte und ergänzt fehlende als leere Liste", () => {
    const place = { id: "mitte", name: "Mitte", lat: 51.48, lon: 7.22 };
    expect(() => parseRegistry({ ...buildRegistry(), places: [place, place] })).toThrow(
      /Doppelte Startpunkt-ID: mitte/,
    );
    const withoutPlaces: Partial<ReturnType<typeof buildRegistry>> = buildRegistry();
    delete withoutPlaces.places;
    expect(parseRegistry(withoutPlaces).places).toEqual([]);
  });

  it("prüft Koordinaten", () => {
    expect(() => parseRegistry(buildRegistry([buildClub({ geo: { lat: 120, lon: 7 } })]))).toThrow(
      /Ungültiges Vereinsregister/,
    );
  });

  it("lehnt unbekannte Felder ab (Tippfehler-Schutz)", () => {
    const club = { ...buildClub(), webiste: "https://x.de" };
    expect(() => parseRegistry(buildRegistry([club]))).toThrow(/webiste/);
  });

  it("lehnt einen Verein ohne Facilities ab", () => {
    expect(() => parseRegistry(buildRegistry([buildClub({ facilities: [] })]))).toThrow();
  });
});

describe("clubSchema", () => {
  it.each([
    ["/logos/tc-rechen.png", true],
    ["/logos/tc-suedpark.svg", true],
    ["https://evil.example/logo.png", false],
    ["/logos/../secret.png", false],
  ])("Logo %s gültig: %s", (logo, valid) => {
    expect(clubSchema.safeParse({ ...buildClub(), logo }).success).toBe(valid);
  });
});

describe("facilitySchema", () => {
  const parse = (overrides: object) =>
    facilitySchema.safeParse({ ...buildFacility(), ...overrides });

  it.each([
    [{ provider: "ebusy", host: "tc.ebusy.de", path: "/court-module/1" }, true],
    [{ provider: "ebusy", host: "evil.example.com", path: "/court-module/1" }, false],
    [{ provider: "ebusy", host: "tc.ebusy.de", path: "court-module" }, false],
    [{ provider: "ebusy", host: "tc.ebusy.de", path: "/x", extra: 1 }, false],
    [{ provider: "tennisclubnet", url: "https://www.tc.de/Platzbuchung" }, true],
    [{ provider: "activecourt", origin: "https://tennishalle-harpen.de" }, true],
    [{ provider: "activecourt", origin: "https://tennishalle-harpen.de", typeId: 2 }, true],
    [{ provider: "activecourt", origin: "https://tennishalle-harpen.de/reservations.php" }, false],
    [{ provider: "activecourt", origin: "http://tennishalle-harpen.de" }, false],
    [{ provider: "activecourt", origin: "https://tennishalle-harpen.de", typeId: 0 }, false],
    [{ provider: "bookandplay", clubId: "WTV-3163", tab: "Tennishalle" }, true],
    [{ provider: "bookandplay", clubId: "WTV-3163", ignoreCourts: ["Bouleplatz"] }, true],
    [{ provider: "bookandplay", clubId: "3163" }, false],
    [{ provider: "bookandplay", clubId: "WTV-3163", tab: "" }, false],
    [{ provider: "tennisclubnet", url: "keine-url" }, false],
    [{ provider: "manual" }, true],
    [{ provider: "manual", contact: "Tel. 0234 123" }, true],
    [{ provider: "unbekannt", url: "https://x.de" }, false],
  ])("Quelle %j gültig: %s", (source, valid) => {
    expect(parse({ source }).success).toBe(valid);
  });

  it.each([
    [{ from: "04-01", to: "10-31" }, true],
    [{ from: "10-01", to: "04-30" }, true],
    [{ from: "02-30", to: "10-31" }, false],
    [{ from: "4-1", to: "10-31" }, false],
  ])("Saison %j gültig: %s", (season, valid) => {
    expect(parse({ season }).success).toBe(valid);
  });

  it("verlangt eine gültige Gastregel", () => {
    expect(parse({ guests: { access: "vielleicht" } }).success).toBe(false);
    expect(parse({ guests: { access: "yes", priceEurPerHour: -5 } }).success).toBe(false);
  });
});

describe("isInSeason", () => {
  const summer = { from: "04-01", to: "10-31" };
  const winter = { from: "10-01", to: "04-30" };

  it("gilt ohne Saison immer", () => {
    expect(isInSeason(undefined, "2027-01-07")).toBe(true);
  });

  it.each([
    ["2027-03-31", false],
    ["2027-04-01", true],
    ["2027-10-31", true],
    ["2027-11-01", false],
  ])("Sommersaison am %s: %s", (date, expected) => {
    expect(isInSeason(summer, date)).toBe(expected);
  });

  it.each([
    ["2027-01-07", true],
    ["2027-04-30", true],
    ["2027-05-01", false],
    ["2027-10-01", true],
  ])("jahresübergreifende Wintersaison am %s: %s", (date, expected) => {
    expect(isInSeason(winter, date)).toBe(expected);
  });
});
