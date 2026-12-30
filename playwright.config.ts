import { defineConfig } from "@playwright/test";

/**
 * E2E-Tests gegen den Produktions-Build im Demo-Modus (erfundene Daten, kein Netzwerk).
 * Genutzt wird das installierte Microsoft Edge – kein Browser-Download nötig.
 * Start: `npm run e2e` (baut vorher).
 */
const PORT = 3100;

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
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/status`,
    env: { SPORTS_MONITOR_DEMO: "1" },
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
