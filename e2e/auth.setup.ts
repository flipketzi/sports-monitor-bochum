import { expect, test as setup } from "@playwright/test";
import { E2E_PASSWORD } from "../playwright.config";

setup("über die Passwortmaske anmelden", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Passwort").fill(E2E_PASSWORD);
  await page.getByRole("button", { name: "Entsperren" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Freie Tennisplätze in Bochum");
  await page.context().storageState({ path: "playwright/.auth/zugang.json" });
});
