import { buildClubAvailability, buildDay, buildFacilityAvailability } from "@/testing/builders";
import { arrangeDay } from "./arrange";

const near = { lat: 51.48, lon: 7.22 };
const far = { lat: 51.5, lon: 7.32 };
const day = buildDay([
  buildClubAvailability({ id: "a", name: "A", geo: far }),
  buildClubAvailability({ id: "b", name: "B" }),
  buildClubAvailability({ id: "c", name: "C", geo: near }),
]);
const ids = (d: typeof day) => d.clubs.map((club) => club.club.id);
const start = { ...near, label: "Innenstadt" };

describe("arrangeDay – Preis", () => {
  const priced = (id: string, cents: number) =>
    buildClubAvailability({ id, name: id.toUpperCase() }, [
      buildFacilityAvailability({
        courts: [
          {
            court: { id: "1", name: "1" },
            free: [{ start: 1080, end: 1140 }],
            prices: [{ start: 1080, end: 1140, cents }],
          },
        ],
      }),
    ]);

  it("stellt den günstigsten freien Platz vorn, Vereine ohne Preis ans Ende", () => {
    const day = buildDay([
      buildClubAvailability({ id: "ohne", name: "Ohne" }),
      priced("teuer", 2900),
      priced("billig", 1900),
    ]);
    expect(
      ids(arrangeDay(day, { sort: "price", favorites: "all" }, { favorites: new Set() })),
    ).toEqual(["billig", "teuer", "ohne"]);
  });
});

describe("arrangeDay", () => {
  it("lässt die Reihenfolge ohne Einstellungen unverändert", () => {
    expect(
      ids(arrangeDay(day, { sort: "free", favorites: "all" }, { favorites: new Set() })),
    ).toEqual(["a", "b", "c"]);
  });

  it("sortiert nur mit Startpunkt nach Entfernung", () => {
    const query = { sort: "distance", favorites: "all" } as const;
    expect(ids(arrangeDay(day, query, { favorites: new Set() }))).toEqual(["a", "b", "c"]);
    expect(ids(arrangeDay(day, query, { favorites: new Set(), start }))).toEqual(["c", "a", "b"]);
  });

  it("stellt Favoriten auch bei Entfernungssortierung vorn und filtert auf Wunsch", () => {
    const preferences = { favorites: new Set(["a"]), start };
    expect(ids(arrangeDay(day, { sort: "distance", favorites: "all" }, preferences))).toEqual([
      "a",
      "c",
      "b",
    ]);
    expect(ids(arrangeDay(day, { sort: "distance", favorites: "only" }, preferences))).toEqual([
      "a",
    ]);
  });
});
