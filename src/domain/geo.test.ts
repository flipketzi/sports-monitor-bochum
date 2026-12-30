import {
  distanceKm,
  formatDistance,
  OWN_POSITION_LABEL,
  parsePosition,
  parseStartPoint,
  roundCoordinate,
  routeUrl,
  serializeStartPoint,
  sortByDistance,
} from "./geo";

const places = [{ id: "mitte", name: "Innenstadt", lat: 51.4818, lon: 7.2197 }];
const hbf = { lat: 51.4787, lon: 7.2232 };
const ruhrPark = { lat: 51.4936, lon: 7.2868 };

describe("Entfernung", () => {
  it("berechnet die Luftlinie", () => {
    expect(distanceKm(hbf, hbf)).toBe(0);
    // Bochum Hbf → Ruhr-Park ≈ 4,7 km Luftlinie
    expect(distanceKm(hbf, ruhrPark)).toBeCloseTo(4.7, 1);
    expect(distanceKm(hbf, ruhrPark)).toBeCloseTo(distanceKm(ruhrPark, hbf), 10);
  });

  it("formatiert bewusst ungefähr", () => {
    expect(formatDistance(0.02)).toBe("ca. 100 m");
    expect(formatDistance(0.84)).toBe("ca. 800 m");
    expect(formatDistance(4.23)).toBe("ca. 4,2 km");
    expect(formatDistance(12)).toBe("ca. 12,0 km");
  });

  it("rundet Koordinaten auf drei Stellen", () => {
    expect(roundCoordinate(51.45678)).toBe(51.457);
  });

  it("sortiert nach Entfernung, ohne Koordinaten ans Ende", () => {
    const items = [{ id: "weit", geo: ruhrPark }, { id: "ohne" }, { id: "nah", geo: hbf }] as {
      id: string;
      geo?: { lat: number; lon: number };
    }[];
    expect(sortByDistance(items, places[0]!, (item) => item.geo).map((item) => item.id)).toEqual([
      "nah",
      "weit",
      "ohne",
    ]);
  });

  it("verlinkt die Route nur mit dem Ziel", () => {
    expect(routeUrl(hbf)).toBe("https://www.google.com/maps/dir/?api=1&destination=51.4787,7.2232");
  });
});

describe("Startpunkt", () => {
  it("speichert Stadtteile und gerundete Positionen", () => {
    expect(serializeStartPoint({ placeId: "mitte" })).toBe("place:mitte");
    expect(serializeStartPoint({ lat: 51.456789, lon: 7.123456 })).toBe("pos:51.457,7.123");
  });

  it("liest Stadtteile und Positionen", () => {
    expect(parseStartPoint("place:mitte", places)).toEqual({
      lat: 51.4818,
      lon: 7.2197,
      label: "Innenstadt",
    });
    expect(parseStartPoint("pos:51.457,7.123", places)).toEqual({
      lat: 51.457,
      lon: 7.123,
      label: OWN_POSITION_LABEL,
    });
  });

  it("verwirft Unbekanntes und Ungültiges", () => {
    expect(parseStartPoint(undefined, places)).toBeUndefined();
    expect(parseStartPoint("place:mond", places)).toBeUndefined();
    expect(parseStartPoint("pos:95,7", places)).toBeUndefined();
    expect(parseStartPoint("pos:51.4567891,7", places)).toBeUndefined();
    expect(parseStartPoint("irgendwas", places)).toBeUndefined();
  });

  it("prüft Formularwerte für den eigenen Standort", () => {
    expect(parsePosition("51.45", "7.2")).toEqual({ lat: 51.45, lon: 7.2 });
    expect(parsePosition("", "7.2")).toBeUndefined();
    expect(parsePosition(null, "7.2")).toBeUndefined();
    expect(parsePosition("abc", "7.2")).toBeUndefined();
    expect(parsePosition("51", "200")).toBeUndefined();
  });
});
