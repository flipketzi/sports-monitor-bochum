import { rainyRanges } from "./weather";

const hour = (h: number, probability: number) => ({ start: h * 60, probability, mm: 0.4 });
const day = { start: 6 * 60, end: 24 * 60 };

describe("rainyRanges", () => {
  it("fasst aufeinanderfolgende Regenstunden zusammen und merkt das Maximum", () => {
    const hours = [hour(15, 60), hour(16, 80), hour(17, 55), hour(18, 20), hour(20, 90)];
    expect(rainyRanges(hours, day)).toEqual([
      { start: 15 * 60, end: 18 * 60, probability: 80 },
      { start: 20 * 60, end: 21 * 60, probability: 90 },
    ]);
  });

  it("schneidet auf das Zeitfenster zu und ignoriert Stunden außerhalb", () => {
    const window = { start: 16 * 60 + 30, end: 21 * 60 };
    expect(rainyRanges([hour(5, 99), hour(16, 70), hour(21, 99)], window)).toEqual([
      { start: 16 * 60 + 30, end: 17 * 60, probability: 70 },
    ]);
  });

  it("nimmt eine eigene Schwelle und unsortierte Eingaben", () => {
    expect(rainyRanges([hour(9, 30), hour(8, 40)], day, 30)).toEqual([
      { start: 8 * 60, end: 10 * 60, probability: 40 },
    ]);
    expect(rainyRanges([], day)).toEqual([]);
  });
});
