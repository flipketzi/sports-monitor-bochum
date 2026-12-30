// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { defaultQuery } from "@/domain/query";
import { FavoriteButton, FavoriteFilter } from "./Favorites";

const today = "2027-01-07";

describe("FavoriteButton", () => {
  it("zeigt den Zustand und bindet die Aktion an den Verein", () => {
    const toggle = async (clubId: string) => void clubId;
    const bind = vi.spyOn(toggle as unknown as { bind: (...args: unknown[]) => unknown }, "bind");
    const { rerender } = render(
      <FavoriteButton clubId="a" clubName="Alpha" control={{ favorites: new Set(), toggle }} />,
    );
    const button = screen.getByRole("button", { name: "Alpha als Favorit" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button).toHaveAttribute("title", "Als Favorit merken");
    expect(bind).toHaveBeenCalledWith(null, "a");

    rerender(
      <FavoriteButton
        clubId="a"
        clubName="Alpha"
        control={{ favorites: new Set(["a"]), toggle }}
        tone="dark"
      />,
    );
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button).toHaveAttribute("title", "Aus den Favoriten entfernen");
    expect(button.className).toContain("text-court-line");
  });
});

describe("FavoriteFilter", () => {
  it("verlinkt beide Varianten und markiert die aktive", () => {
    const query = { ...defaultQuery(today), fromHour: 18, favorites: "only" as const };
    render(<FavoriteFilter query={query} today={today} path="/woche" count={3} />);
    expect(screen.getByRole("link", { name: "Alle Vereine" })).toHaveAttribute(
      "href",
      "/woche?from=18",
    );
    const only = screen.getByRole("link", { name: "Nur Favoriten (3)" });
    expect(only).toHaveAttribute("href", "/woche?from=18&fav=only");
    expect(only).toHaveAttribute("aria-current", "true");
  });
});
