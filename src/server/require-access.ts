import { cookies } from "next/headers";
import { ACCESS_COOKIE, configuredPassword, hasAccess } from "@/server/access";

/**
 * Zweite Sicherung in jeder Server Action: Der Proxy schützt zwar alle Routen, aber eine
 * geänderte Matcher-Regel soll nicht unbemerkt Aktionen freigeben.
 */
export async function requireAccess(): Promise<void> {
  const cookie = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!(await hasAccess(cookie, configuredPassword()))) {
    throw new Error("Kein Zugang – bitte zuerst das Passwort eingeben.");
  }
}
