import { defineConfig } from "@playwright/test";

/**
 * E2E-Tests gegen den Produktions-Build im Demo-Modus (erfundene Daten, kein Netzwerk).
 * Genutzt wird das installierte Microsoft Edge – kein Browser-Download nötig.
 * Start: `npm run e2e` (baut vorher).
 */
const PORT = 3100;
export const E2E_PASSWORD = "e2e-vorhand";
const STORAGE_STATE = "playwright/.auth/zugang.json";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "msedge",
    locale: "de-DE",
    timezoneId: "Europe/Berlin",
    trace: "retain-on-failure",
  },
  projects: [
    // Meldet sich einmal über die Passwortmaske an und speichert das Cookie.
    { name: "anmelden", testMatch: /\.setup\.ts$/ },
    {
      name: "app",
      testMatch: /\.spec\.ts$/,
      dependencies: ["anmelden"],
      use: { storageState: STORAGE_STATE },
    },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    env: { SPORTS_MONITOR_DEMO: "1", SPORTS_MONITOR_PASSWORD: E2E_PASSWORD },
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
