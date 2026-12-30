import { buildClubAvailability, buildFacilityAvailability } from "@/testing/builders";
import { centsPerHour, cheapestCents, formatEuro, formatPriceSpan, priceSpan } from "./prices";

const h = (hours: number) => hours * 60;
const prices = [
  { start: h(17), end: h(18), cents: 1900 },
  { start: h(18), end: h(19), cents: 2100 },
  { start: h(19), end: h(19) + 30, cents: 1150 },
];

describe("Preise", () => {
  it("rechnet auf Stundenpreise um", () => {
    expect(centsPerHour(prices[0]!)).toBe(1900);
    expect(centsPerHour(prices[2]!)).toBe(2300);
  });

  it("bestimmt die Spanne der Preise, die freie Fenster berühren", () => {
    expect(priceSpan(prices, [{ start: h(18), end: h(20) }])).toEqual({ min: 2100, max: 2300 });
    expect(priceSpan(prices, [{ start: h(17), end: h(18) }])).toEqual({ min: 1900, max: 1900 });
    expect(priceSpan(prices, [{ start: h(8), end: h(9) }])).toBeUndefined();
    expect(priceSpan(undefined, [{ start: h(8), end: h(9) }])).toBeUndefined();
  });

  it("findet den günstigsten freien Platz eines Vereins", () => {
    const club = buildClubAvailability({}, [
      buildFacilityAvailability({
        courts: [
          { court: { id: "1", name: "1" }, free: [{ start: h(18), end: h(19) }], prices },
          { court: { id: "2", name: "2" }, free: [{ start: h(17), end: h(18) }], prices },
          { court: { id: "3", name: "3" }, free: [{ start: h(17), end: h(18) }] },
        ],
      }),
    ]);
    expect(cheapestCents(club)).toBe(1900);
    expect(cheapestCents(buildClubAvailability())).toBeUndefined();
  });

  it("formatiert Euro-Beträge und Spannen", () => {
    expect(formatEuro(2100)).toBe("21 €");
    expect(formatEuro(2150)).toBe("21,50 €");
    expect(formatPriceSpan({ min: 2100, max: 2100 })).toBe("21 €/h");
    expect(formatPriceSpan({ min: 1900, max: 2350 })).toBe("19–23,50 €/h");
  });
});
