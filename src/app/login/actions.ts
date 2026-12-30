"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  ACCESS_COOKIE,
  ACCESS_MAX_AGE_S,
  accessToken,
  configuredPassword,
  LOGIN_PATH,
  passwordMatches,
  safeNextPath,
  WRONG_PASSWORD_DELAY_MS,
} from "@/server/access";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Prüft das Passwort, merkt sich den Zugang im Browser und springt zur gewünschten Seite. */
export async function loginAction(form: FormData): Promise<void> {
  const target = safeNextPath(form.get("weiter"));
  const password = configuredPassword();
  const input = form.get("passwort");

  if (typeof input !== "string" || !(await passwordMatches(input, password))) {
    await wait(WRONG_PASSWORD_DELAY_MS);
    const params = new URLSearchParams({ fehler: "1" });
    if (target !== "/") params.set("weiter", target);
    redirect(`${LOGIN_PATH}?${params}`);
  }

  // Hinter einem HTTPS-Proxy nur über HTTPS senden; lokal (http://localhost) geht es ohne.
  const secure = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(ACCESS_COOKIE, await accessToken(password!), {
    path: "/",
    maxAge: ACCESS_MAX_AGE_S,
    sameSite: "lax",
    httpOnly: true,
    secure,
  });
  redirect(target);
}
