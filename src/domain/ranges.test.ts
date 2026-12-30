import { clipRanges, duration, mergeRanges, subtractRanges, totalDuration } from "./ranges";

const r = (start: number, end: number) => ({ start, end });

describe("mergeRanges", () => {
  it("sortiert und verschmilzt überlappende und angrenzende Intervalle", () => {
    expect(mergeRanges([r(600, 660), r(480, 540), r(530, 600), r(700, 720)])).toEqual([
      r(480, 660),
      r(700, 720),
    ]);
  });

  it("verwirft leere und ungültige Intervalle", () => {
    expect(mergeRanges([r(500, 500), r(600, 550)])).toEqual([]);
  });

  it("verändert die Eingabe nicht", () => {
    const input = [r(480, 540), r(500, 600)];
    mergeRanges(input);
    expect(input).toEqual([r(480, 540), r(500, 600)]);
  });

  it("behält umschlossene Intervalle im äußeren", () => {
    expect(mergeRanges([r(480, 720), r(500, 520)])).toEqual([r(480, 720)]);
  });
});

describe("subtractRanges", () => {
  const day = r(480, 1320);

  it("liefert den ganzen Bereich ohne Löcher", () => {
    expect(subtractRanges(day, [])).toEqual([day]);
  });

  it("schneidet Belegungen heraus", () => {
    expect(subtractRanges(day, [r(600, 660), r(1080, 1200)])).toEqual([
      r(480, 600),
      r(660, 1080),
      r(1200, 1320),
    ]);
  });

  it("ignoriert Belegungen außerhalb und kappt überstehende", () => {
    expect(subtractRanges(day, [r(0, 420), r(420, 540), r(1300, 1500), r(1400, 1500)])).toEqual([
      r(540, 1300),
    ]);
  });

  it("liefert nichts bei vollständiger Belegung", () => {
    expect(subtractRanges(day, [r(480, 900), r(880, 1320)])).toEqual([]);
  });

  it("bricht bei Belegungen nach Tagesende ab", () => {
    expect(subtractRanges(day, [r(600, 660), r(1400, 1500)])).toEqual([r(480, 600), r(660, 1320)]);
  });
});

describe("clipRanges", () => {
  it("schneidet auf das Fenster zu und entfernt leere Reste", () => {
    expect(clipRanges([r(480, 600), r(660, 1200), r(1260, 1320)], r(1080, 1260))).toEqual([
      r(1080, 1200),
    ]);
  });
});

describe("duration / totalDuration", () => {
  it("summiert Dauern", () => {
    expect(duration(r(480, 540))).toBe(60);
    expect(totalDuration([r(480, 540), r(600, 630)])).toBe(90);
    expect(totalDuration([])).toBe(0);
  });
});
