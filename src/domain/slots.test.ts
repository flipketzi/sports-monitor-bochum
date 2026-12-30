import { buildSchedule } from "@/testing/builders";
import { ceilToGrid, computeFreeTimes } from "./slots";

describe("ceilToGrid", () => {
  it("rundet auf das nächste Raster ab Tagesbeginn auf", () => {
    expect(ceilToGrid(18 * 60 + 10, 7 * 60, 30)).toBe(18 * 60 + 30);
    expect(ceilToGrid(18 * 60, 7 * 60, 30)).toBe(18 * 60);
    expect(ceilToGrid(7 * 60 + 1, 7 * 60 + 15, 60)).toBe(7 * 60 + 15);
  });

  it("berücksichtigt einen Tagesbeginn, der nicht auf der vollen Stunde liegt", () => {
    expect(ceilToGrid(8 * 60, 7 * 60 + 30, 60)).toBe(8 * 60 + 30);
  });

  it("lehnt eine Rasterweite <= 0 ab", () => {
    expect(() => ceilToGrid(100, 0, 0)).toThrow(RangeError);
  });
});

describe("computeFreeTimes", () => {
  it("hängt die Preise je Platz an, falls bekannt", () => {
    const schedule = buildSchedule({
      courts: [
        { id: "1", name: "Platz 1" },
        { id: "2", name: "Platz 2" },
      ],
      prices: [{ courtId: "1", start: 1080, end: 1140, cents: 2100 }],
    });
    const [first, second] = computeFreeTimes(schedule);
    expect(first?.prices).toEqual([{ start: 1080, end: 1140, cents: 2100 }]);
    expect(second).not.toHaveProperty("prices");
  });

  it("zieht Belegungen pro Platz ab", () => {
    const schedule = buildSchedule({
      courts: [
        { id: "1", name: "Platz 1" },
        { id: "2", name: "Platz 2" },
      ],
      occupancies: [
        { courtId: "1", start: 600, end: 720, kind: "booking" },
        { courtId: "2", start: 480, end: 1320, kind: "blocking" },
      ],
    });

    expect(computeFreeTimes(schedule)).toEqual([
      {
        court: { id: "1", name: "Platz 1" },
        free: [
          { start: 480, end: 600 },
          { start: 720, end: 1320 },
        ],
      },
      { court: { id: "2", name: "Platz 2" }, free: [] },
    ]);
  });

  it("blendet vergangene Zeit aus und beginnt am nächsten Rasterpunkt", () => {
    const schedule = buildSchedule({ slotMinutes: 30 });
    expect(computeFreeTimes(schedule, { notBefore: 18 * 60 + 10 })[0]?.free).toEqual([
      { start: 18 * 60 + 30, end: 22 * 60 },
    ]);
  });

  it("verwirft Restfenster, die kürzer als ein Raster sind", () => {
    const schedule = buildSchedule({
      slotMinutes: 60,
      occupancies: [
        { courtId: "1", start: 510, end: 600, kind: "booking" },
        { courtId: "1", start: 630, end: 1320, kind: "booking" },
      ],
    });
    expect(computeFreeTimes(schedule)[0]?.free).toEqual([]);
  });

  it("liefert nach Tagesende keine freien Zeiten mehr", () => {
    expect(computeFreeTimes(buildSchedule(), { notBefore: 23 * 60 })[0]?.free).toEqual([]);
  });
});
