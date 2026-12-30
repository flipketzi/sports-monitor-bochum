// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import type { AvailabilityService } from "@/server/availability-service";
import { buildRegistry } from "@/testing/builders";
import { checkSourcesNow } from "./actions";
import StatusPage from "./page";

const checkSources = vi.fn();
const revalidatePath = vi.fn();
const fakeService = {
  registry: buildRegistry(),
  sourceStatus: () => [
    {
      club: { id: "a", name: "Club A" },
      facility: { id: "halle", label: "Halle", kind: "indoor" },
      provider: "ebusy",
      inSeason: true,
    },
  ],
  checkSources,
} as unknown as AvailabilityService;

vi.mock("@/server/container", () => ({ getAvailabilityService: () => fakeService }));
vi.mock("next/cache", () => ({ revalidatePath: (path: string) => revalidatePath(path) }));

describe("/status", () => {
  it("rendert den Quellenstatus des Service", () => {
    render(<StatusPage />);
    expect(screen.getByText("Club A")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Jetzt alle prüfen" })).toBeInTheDocument();
  });

  it("prüft alle Quellen und aktualisiert die Seite", async () => {
    checkSources.mockResolvedValue([]);
    await checkSourcesNow();
    expect(checkSources).toHaveBeenCalledOnce();
    expect(revalidatePath).toHaveBeenCalledWith("/status");
  });
});
