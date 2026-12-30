import { buildClubAvailability, buildDay, buildFacilityAvailability } from "@/testing/builders";
import { hasData } from "./availability";
import {
  applyQuery,
  clubFreeMinutes,
  filterFreeTimes,
  freeMinutes,
  matchesGuests,
  matchesKind,
} from "./filters";
import { defaultQuery } from "./query";

const query = defaultQuery("2027-01-07");

describe("matchesKind", () => {
  const indoor = buildFacilityAvailability({}, { kind: "indoor" });
  it("lässt bei 'all' alles durch und filtert sonst nach Art", () => {
    expect(matchesKind(indoor, query)).toBe(true);
    expect(matchesKind(indoor, { ...query, kind: "indoor" })).toBe(true);
    expect(matchesKind(indoor, { ...query, kind: "outdoor" })).toBe(false);
  });
});

describe("matchesGuests", () => {
  it.each([
    ["yes", true],
    ["unknown", true],
    ["with-member", false],
    ["no", false],
  ] as const)("Zugang '%s' ist für Nichtmitglieder sichtbar: %s", (access, visible) => {
    const facility = buildFacilityAvailability({}, { guests: { access } });
    expect(matchesGuests(facility, query)).toBe(visible);
    expect(matchesGuests(facility, { ...query, guests: "all" })).toBe(true);
  });
});

describe("filterFreeTimes", () => {
  const facility = buildFacilityAvailability({
    courts: [
      {
        court: { id: "1", name: "Platz 1" },
        free: [
          { start: 8 * 60, end: 9 * 60 },
          { start: 17 * 60, end: 19 * 60 + 30 },
        ],
      },
      { court: { id: "2", name: "Platz 2" }, free: [{ start: 10 * 60, end: 11 * 60 }] },
    ],
  });

  it("schneidet auf das Zeitfenster zu und entfernt Plätze ohne freie Zeit", () => {
    const result = filterFreeTimes(facility, { ...query, fromHour: 18, toHour: 21 });
    expect(result.courts).toEqual([
      { court: { id: "1", name: "Platz 1" }, free: [{ start: 18 * 60, end: 19 * 60 + 30 }] },
    ]);
  });

  it("entfernt Fenster unterhalb der Mindestdauer", () => {
    const result = filterFreeTimes(facility, {
      ...query,
      fromHour: 18,
      toHour: 21,
      minDuration: 120,
    });
    expect(result.courts).toEqual([]);
  });
});

describe("freeMinutes / clubFreeMinutes", () => {
  it("summiert alle freien Minuten", () => {
    const facility = buildFacilityAvailability();
    expect(freeMinutes(facility)).toBe(14 * 60);
    expect(clubFreeMinutes(buildClubAvailability({}, [facility, facility]))).toBe(28 * 60);
  });
});

describe("applyQuery", () => {
  const busy = buildClubAvailability({ id: "b", name: "B-Club" }, [
    buildFacilityAvailability({
      courts: [{ court: { id: "1", name: "P1" }, free: [{ start: 480, end: 540 }] }],
    }),
  ]);
  const free = buildClubAvailability({ id: "a", name: "A-Club" }, [buildFacilityAvailability()]);
  const membersOnly = buildClubAvailability({ id: "m", name: "M-Club" }, [
    buildFacilityAvailability({}, { guests: { access: "no" } }),
  ]);
  const offSeason = buildClubAvailability({ id: "o", name: "Aaa Saison" }, [
    buildFacilityAvailability({ status: "off-season", courts: [] }, { kind: "outdoor" }),
  ]);

  it("sortiert nach freien Minuten und dann nach Name", () => {
    const tie = buildClubAvailability({ id: "z", name: "Z-Club" }, [buildFacilityAvailability()]);
    const result = applyQuery(buildDay([busy, tie, free]), query);
    expect(result.clubs.map((club) => club.club.id)).toEqual(["a", "z", "b"]);
  });

  it("entfernt Vereine, deren Facilities alle herausgefiltert wurden", () => {
    const result = applyQuery(buildDay([membersOnly, free]), query);
    expect(result.clubs.map((club) => club.club.id)).toEqual(["a"]);
  });

  it("behält Facilities ohne Daten (z. B. Saisonpause) sichtbar", () => {
    const result = applyQuery(buildDay([offSeason]), { ...query, kind: "outdoor" });
    expect(result.clubs[0]?.facilities[0]?.status).toBe("off-season");
  });

  it("verändert das Eingabeobjekt nicht", () => {
    const day = buildDay([busy, free]);
    const snapshot = structuredClone(day);
    applyQuery(day, { ...query, fromHour: 20 });
    expect(day).toEqual(snapshot);
  });
});

describe("hasData", () => {
  it("gilt nur für ok und stale", () => {
    expect(hasData("ok")).toBe(true);
    expect(hasData("stale")).toBe(true);
    expect(hasData("error")).toBe(false);
    expect(hasData("unsupported")).toBe(false);
  });
});
