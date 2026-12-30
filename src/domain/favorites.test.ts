import {
  favoritesFirst,
  MAX_FAVORITES,
  parseFavorites,
  pickFavorites,
  serializeFavorites,
  toggleFavorite,
} from "./favorites";

describe("Favoriten", () => {
  it("liest das Cookie tolerant und verwirft Ungültiges", () => {
    expect(parseFavorites(undefined).size).toBe(0);
    expect(parseFavorites("")).toEqual(new Set());
    expect(parseFavorites("tc-a, tc-b,<script>,,TC-C")).toEqual(new Set(["tc-a", "tc-b"]));
    const many = Array.from({ length: 60 }, (_, i) => `c${i}`).join(",");
    expect(parseFavorites(many).size).toBe(MAX_FAVORITES);
  });

  it("schreibt sortiert und schaltet um", () => {
    let favorites = toggleFavorite(new Set(), "b");
    favorites = toggleFavorite(favorites, "a");
    expect(serializeFavorites(favorites)).toBe("a,b");
    expect(serializeFavorites(toggleFavorite(favorites, "b"))).toBe("a");
    expect(serializeFavorites(parseFavorites(serializeFavorites(favorites)))).toBe("a,b");
  });

  it("nimmt über der Obergrenze keine weiteren auf", () => {
    const full = new Set(Array.from({ length: MAX_FAVORITES }, (_, i) => `c${i}`));
    expect(toggleFavorite(full, "neu").has("neu")).toBe(false);
    expect(toggleFavorite(full, "c0").size).toBe(MAX_FAVORITES - 1);
  });

  it("stellt Favoriten stabil nach vorn", () => {
    expect(favoritesFirst(["a", "b", "c", "d"], new Set(["d", "b"]), (id) => id)).toEqual([
      "b",
      "d",
      "a",
      "c",
    ]);
  });

  it("filtert auf Wunsch auf Favoriten", () => {
    const favorites = new Set(["b"]);
    expect(pickFavorites(["a", "b"], "all", favorites, (id) => id)).toEqual(["b", "a"]);
    expect(pickFavorites(["a", "b"], "only", favorites, (id) => id)).toEqual(["b"]);
    expect(pickFavorites(["a", "b"], "only", new Set(), (id) => id)).toEqual([]);
  });
});
