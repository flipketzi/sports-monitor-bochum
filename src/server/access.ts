/**
 * Zugangsschutz: ein gemeinsames Passwort (`SPORTS_MONITOR_PASSWORD`). Nach der Eingabe
 * merkt sich der Browser ein Cookie mit einem daraus abgeleiteten Token (HMAC-SHA-256).
 * Das Passwort selbst landet nie im Cookie; ändert es sich, sind alle alten Cookies ungültig.
 * Ist kein Passwort gesetzt, bleibt die App gesperrt (fail closed).
 */

export const ACCESS_COOKIE = "zugang";
/** Höchstdauer, die Browser für Cookies akzeptieren (400 Tage). */
export const ACCESS_MAX_AGE_S = 400 * 24 * 60 * 60;
export const LOGIN_PATH = "/login";
/** Bremst das Durchprobieren von Passwörtern. */
export const WRONG_PASSWORD_DELAY_MS = 1000;

const TOKEN_CONTEXT = "sports-monitor:zugang:v1";

type Env = Record<string, string | undefined>;

/** Konfiguriertes Passwort oder `undefined`, wenn keins gesetzt ist. */
export function configuredPassword(env: Env = process.env): string | undefined {
  const value = env.SPORTS_MONITOR_PASSWORD?.trim();
  return value ? value : undefined;
}

/** Token, das im Cookie steht: HMAC-SHA-256 des Passworts (Schlüssel: fester Kontext) als Hex. */
export async function accessToken(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(TOKEN_CONTEXT),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(password));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

/** Vergleich in konstanter Zeit (bei gleicher Länge). */
function sameString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Ist das Cookie gültig für das konfigurierte Passwort? */
export async function hasAccess(
  cookieValue: string | undefined,
  password: string | undefined,
): Promise<boolean> {
  if (!password || !cookieValue) return false;
  return sameString(cookieValue, await accessToken(password));
}

/** Stimmt die Eingabe? Verglichen werden die Tokens, nicht die Klartexte. */
export async function passwordMatches(
  input: string,
  password: string | undefined,
): Promise<boolean> {
  if (!password) return false;
  return sameString(await accessToken(input), await accessToken(password));
}

/** Nur relative Pfade dieser App als Rücksprungziel, sonst die Startseite. */
export function safeNextPath(raw: unknown): string {
  if (typeof raw !== "string" || !raw.startsWith("/")) return "/";
  if (raw.startsWith("//") || raw.startsWith("/\\") || raw.startsWith(LOGIN_PATH)) return "/";
  return raw;
}
