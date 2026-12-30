import { axisHours, axisLabels, barPosition } from "./timeline";
import { monogram } from "./ClubLogo";

const h = (hours: number) => hours * 60;
const axis = { start: h(6), end: h(24) };

describe("barPosition", () => {
  it("rechnet Zeitfenster in Prozent der Achse um", () => {
    expect(barPosition({ start: h(15), end: h(24) }, axis)).toEqual({ left: 50, width: 50 });
  });

  it("begrenzt Fenster auf die Achse", () => {
    expect(barPosition({ start: h(5), end: h(9) }, axis)).toEqual({
      left: 0,
      width: (3 / 18) * 100,
    });
  });

  it("liefert Breite 0 für Fenster außerhalb oder eine leere Achse", () => {
    expect(barPosition({ start: h(1), end: h(2) }, axis)).toEqual({ left: 0, width: 0 });
    expect(barPosition({ start: h(8), end: h(9) }, { start: h(8), end: h(8) })).toEqual({
      left: 0,
      width: 0,
    });
  });
});

describe("axisLabels / axisHours", () => {
  it("beschriftet lange Achsen in Drei-Stunden-Schritten", () => {
    expect(axisLabels(axis).map((label) => label.hour)).toEqual([6, 9, 12, 15, 18, 21, 24]);
    expect(axisLabels(axis).at(-1)?.left).toBe(100);
  });

  it("nutzt bei mittleren Achsen Zwei-, bei kurzen Ein-Stunden-Schritte", () => {
    expect(axisLabels({ start: h(8), end: h(18) }).map((l) => l.hour)).toEqual([
      8, 10, 12, 14, 16, 18,
    ]);
    expect(axisLabels({ start: h(18), end: h(21) }).map((l) => l.hour)).toEqual([18, 19, 20, 21]);
  });

  it("zählt die Stunden der Achse, mindestens eine", () => {
    expect(axisHours(axis)).toBe(18);
    expect(axisHours({ start: h(8), end: h(8) })).toBe(1);
  });
});

describe("monogram", () => {
  it.each([
    ["TG Friederika", "TF"],
    ["TC Rot-Weiß Stiepel 1925 e.V.", "TR"],
    ["THC im VfL Bochum 1848", "TI"],
    ["SV Langendreer 04/13", "SL"],
  ])("%s → %s", (name, expected) => {
    expect(monogram(name)).toBe(expected);
  });
});
