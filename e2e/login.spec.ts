import { expect, test } from "@playwright/test";
import { E2E_PASSWORD } from "../playwright.config";

// Diese Tests starten bewusst ohne gespeicherten Zugang.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe("Passwortmaske", () => {
  test("sperrt Seiten und API, bis das Passwort stimmt, und führt zurück zur Seite", async ({
    page,
    request,
  }) => {
    expect((await request.get("/api/availability")).status()).toBe(401);

    await page.goto("/woche?from=18&to=20");
    await expect(page).toHaveURL(/\/login\?weiter=/);

    await page.getByLabel("Passwort").fill("rueckhand");
    await page.getByRole("button", { name: "Entsperren" }).click();
    await expect(page.getByText("Das Passwort stimmt nicht.")).toBeVisible();

    await page.getByLabel("Passwort").fill(E2E_PASSWORD);
    await page.getByRole("button", { name: "Entsperren" }).click();
    await expect(page).toHaveURL(/\/woche\?from=18&to=20$/);

    // Gemerkt: Neuer Tab im selben Browser braucht kein Passwort mehr.
    const tab = await page.context().newPage();
    await tab.goto("/status");
    await expect(tab).toHaveURL(/\/status$/);
    const cookie = (await page.context().cookies()).find((c) => c.name === "zugang");
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.expires).toBeGreaterThan(Date.now() / 1000 + 300 * 24 * 60 * 60);
  });
});
