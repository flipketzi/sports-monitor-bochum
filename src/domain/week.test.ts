import { defaultQuery } from "./query";
import {
  buildClub,
  buildClubAvailability,
  buildFacility,
  buildFacilityAvailability,
} from "@/testing/builders";
import { weekCell, weekClubs, weekDates } from "./week";

const h = (hours: number) => hours * 60;

describe("weekDates", () => {
  it("liefert heute bis einschließlich daysAhead", () => {
    expect(weekDates("2027-01-30", 3)).toEqual([
      "2027-01-30",
      "2027-01-31",
      "2027-02-01",
      "2027-02-02",
    ]);
  });
});

describe("weekClubs", () => {
  const query = defaultQuery("2027-01-07");
  const clubs = [
    buildClub({ id: "z", name: "Zeta", facilities: [buildFacility()] }),
    buildClub({
      id: "m",
      name: "Members",
      facilities: [buildFacility({ guests: { access: "no" } })],
    }),
    buildClub({
      id: "a",
      name: "Alpha",
      facilities: [buildFacility({ kind: "outdoor", guests: { access: "unknown" } })],
    }),
  ];

  const ids = (list: { id: string }[]) => list.map((club) => club.id);

  it("nimmt nur Vereine mit passender Anlage, alphabetisch", () => {
    expect(ids(weekClubs(clubs, query).live)).toEqual(["a", "z"]);
    expect(ids(weekClubs(clubs, { ...query, kind: "indoor" }).live)).toEqual(["z"]);
    expect(ids(weekClubs(clubs, { ...query, guests: "all" }).live)).toEqual(["a", "m", "z"]);
  });

  it("trennt Vereine ohne Daten im Zeitraum ab", () => {
    const result = weekClubs(clubs, query, (facility) => facility.kind === "indoor");
    expect(ids(result.live)).toEqual(["z"]);
    expect(ids(result.withoutData)).toEqual(["a"]);
  });
});

describe("weekCell", () => {
  it("zählt Plätze mit freien Zeiten und den frühesten Beginn", () => {
    const club = buildClubAvailability({}, [
      buildFacilityAvailability({
        courts: [
          { court: { id: "1", name: "1" }, free: [{ start: h(19), end: h(20) }] },
          { court: { id: "2", name: "2" }, free: [] },
        ],
      }),
      buildFacilityAvailability({
        courts: [{ court: { id: "3", name: "3" }, free: [{ start: h(18), end: h(19) }] }],
      }),
    ]);
    expect(weekCell(club)).toEqual({ state: "free", courts: 2, earliest: h(18) });
  });

  it("meldet belegt, wenn Daten da sind, aber nichts frei ist", () => {
    const club = buildClubAvailability({}, [buildFacilityAvailability({ courts: [] })]);
    expect(weekCell(club)).toEqual({ state: "full", courts: 0 });
  });

  it("unterscheidet Fehler von Saisonpause und fehlendem Verein", () => {
    const failed = buildClubAvailability({}, [
      buildFacilityAvailability({ status: "login-required", courts: [] }),
      buildFacilityAvailability({ status: "off-season", courts: [] }),
    ]);
    const errored = buildClubAvailability({}, [
      buildFacilityAvailability({ status: "error", courts: [] }),
    ]);
    const closed = buildClubAvailability({}, [
      buildFacilityAvailability({ status: "off-season", courts: [] }),
    ]);
    expect(weekCell(failed).state).toBe("unknown");
    expect(weekCell(errored).state).toBe("unknown");
    expect(weekCell(closed).state).toBe("closed");
    expect(weekCell(undefined).state).toBe("closed");
  });
});
