// Prüft, ob der Produktions-Build (.next) älter ist als Code, Daten oder Konfiguration.
// Exit-Code 0 = Build aktuell, 1 = neu bauen. Genutzt von „Tennis starten.cmd“.
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const buildId = join(root, ".next", "BUILD_ID");
const inputs = [
  "src",
  "data",
  "public",
  "package.json",
  "package-lock.json",
  "next.config.ts",
  "postcss.config.mjs",
  "tsconfig.json",
];

/** Jüngste Änderungszeit unter `path` (Tests zählen nicht, sie ändern den Build nicht). */
function newestChange(path) {
  if (!existsSync(path)) return 0;
  const stats = statSync(path);
  if (!stats.isDirectory()) return /\.test\.tsx?$/.test(path) ? 0 : stats.mtimeMs;
  return Math.max(0, ...readdirSync(path).map((entry) => newestChange(join(path, entry))));
}

if (!existsSync(buildId)) process.exit(1);
const builtAt = statSync(buildId).mtimeMs;
const changedAt = Math.max(...inputs.map((input) => newestChange(join(root, input))));
process.exit(changedAt > builtAt ? 1 : 0);
