import { expect, test, type Page } from "@playwright/test";

const clubHeadings = (page: Page) => page.locator("article h2");

test.describe("Tagesansicht", () => {
  test("zeigt Demo-Daten, filtert nach Platzart und wechselt den Tag", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("note")).toContainText("Demo-Modus");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Freie Tennisplätze in Bochum",
    );
    expect(await clubHeadings(page).count()).toBeGreaterThan(3);

    await page.getByText("Halle", { exact: true }).first().click();
    await page.getByRole("button", { name: "Anzeigen" }).click();
    await expect(page).toHaveURL(/kind=indoor/);
    await expect(page.getByText("Draußen:")).toHaveCount(0);

    await page.getByRole("link", { name: "Folgetag" }).click();
    await expect(page).toHaveURL(/date=\d{4}-\d{2}-\d{2}/);
    await expect(page.getByRole("navigation", { name: "Tag wechseln" })).toContainText("Morgen");
  });

  test("öffnet Buchungslinks des Vereins (im Demo-Modus example.invalid)", async ({ page }) => {
    await page.goto("/");
    const booking = page.getByRole("link", { name: /Beim Verein buchen/ }).first();
    await expect(booking).toHaveAttribute("href", /^https:\/\/example\.invalid\/demo\//);
    await expect(booking).toHaveAttribute("target", "_blank");
  });
});

test.describe("Favoriten", () => {
  test("Stern stellt den Verein nach vorn, filtert und bleibt nach dem Neuladen", async ({
    page,
  }) => {
    await page.goto("/");
    const last = (await clubHeadings(page).last().textContent())!.trim();
    const star = page.getByRole("button", { name: `${last} als Favorit` });
    await star.click();
    await expect(star).toHaveAttribute("aria-pressed", "true");
    await expect(clubHeadings(page).first()).toHaveText(last);

    await page.getByRole("link", { name: "Nur Favoriten (1)" }).click();
    await expect(page).toHaveURL(/fav=only/);
    await expect(clubHeadings(page)).toHaveText([last]);

    await page.reload();
    await expect(clubHeadings(page)).toHaveText([last]);
    await page.getByRole("button", { name: `${last} als Favorit` }).click();
    await expect(page.getByText(/Noch keine Favoriten/)).toBeVisible();
  });
});

test.describe("Entfernung", () => {
  test("Stadtteil als Startpunkt, Sortierung nach Entfernung", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Nächste zuerst" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await page.getByText("Startpunkt:").click();
    await page.getByLabel("Stadtteil").selectOption({ label: "Laer" });
    await page.getByRole("button", { name: "Übernehmen" }).click();
    await expect(page.locator("summary")).toContainText("Laer");

    await page.getByRole("link", { name: "Nächste zuerst" }).click();
    await expect(page).toHaveURL(/sort=distance/);
    const distances = (
      await page
        .locator("article")
        .getByText(/^ca\. [\d,]+ k?m$/)
        .allTextContents()
    ).map((text) => {
      const value = Number(text.replace(/[^\d,]/g, "").replace(",", "."));
      return text.endsWith(" km") ? value : value / 1000;
    });
    expect(distances.length).toBeGreaterThan(3);
    expect([...distances].sort((a, b) => a - b)).toEqual(distances);
  });

  test("übernimmt den Standort des Browsers", async ({ browser }) => {
    const context = await browser.newContext({
      geolocation: { latitude: 51.4818, longitude: 7.2197 },
      permissions: ["geolocation"],
    });
    const page = await context.newPage();
    await page.goto("/");
    await page.getByText("Startpunkt:").click();
    await page.getByRole("button", { name: "Meinen Standort verwenden" }).click();
    await expect(page.locator("summary")).toContainText("Mein Standort");
    await expect(
      page
        .locator("article")
        .getByText(/^ca\. /)
        .first(),
    ).toBeVisible();
    await context.close();
  });
});

test.describe("Wochenübersicht", () => {
  test("streamt 15 Tage und führt per Klick zur Tagesansicht", async ({ page }) => {
    await page.goto("/woche?from=18&to=21");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Wann ist diese Woche frei?");
    const rows = page.locator("tbody tr");
    await expect(rows).toHaveCount(15);
    await expect(page.locator('tbody tr[aria-busy="true"]')).toHaveCount(0, { timeout: 30_000 });

    const cell = page.getByRole("link", { name: /frei ab/ }).first();
    const target = await cell.getAttribute("href");
    await cell.click();
    await expect(page).toHaveURL(new RegExp(`${target!.replace(/[?#]/g, ".")}$`));
    const anchor = target!.split("#")[1]!;
    await expect(page.locator(`article#${anchor}`)).toBeVisible();
  });
});

test.describe("Vereinsseite", () => {
  test("zeigt Steckbrief, Anlagen und 14 Tage", async ({ page }) => {
    await page.goto("/");
    const first = clubHeadings(page).first();
    const name = (await first.textContent())!.trim();
    await first.getByRole("link").click();
    await expect(page).toHaveURL(/\/verein\/[a-z0-9-]+/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(page.getByRole("heading", { name: "Anlagen und Gastregeln" })).toBeVisible();
    const preview = page.getByRole("table");
    await expect(preview.locator("tbody tr")).toHaveCount(15);
    await expect(preview.locator('tbody tr[aria-busy="true"]')).toHaveCount(0, { timeout: 30_000 });
  });

  test("meldet unbekannte Vereine mit 404", async ({ page }) => {
    const response = await page.goto("/verein/gibt-es-nicht");
    expect(response?.status()).toBe(404);
  });
});

test.describe("Status", () => {
  test("„Jetzt alle prüfen“ fragt alle Quellen ab", async ({ page }) => {
    await page.goto("/status");
    await page.getByRole("button", { name: "Jetzt alle prüfen" }).click();
    const summary = page.getByText(/von \d+ abgefragten Quellen OK/);
    await expect(summary).toBeVisible({ timeout: 30_000 });
    const [, ok, total] = /(\d+) von (\d+)/.exec((await summary.textContent())!)!;
    expect(Number(total)).toBeGreaterThan(5);
    expect(ok).toBe(total);
  });
});
