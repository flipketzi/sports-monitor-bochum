import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, configuredPassword, hasAccess, LOGIN_PATH } from "@/server/access";

/**
 * Passwortschutz vor jeder Seite, API-Route und Server Action. Ohne gültiges Cookie geht es
 * zur Login-Seite (API: 401). Statische Build-Dateien und Logos bleiben frei.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;
  if (pathname === LOGIN_PATH) return NextResponse.next();

  const allowed = await hasAccess(request.cookies.get(ACCESS_COOKIE)?.value, configuredPassword());
  if (allowed) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Passwort erforderlich" }, { status: 401 });
  }
  const login = new URL(LOGIN_PATH, request.url);
  if (pathname !== "/" || search) login.searchParams.set("weiter", pathname + search);
  return NextResponse.redirect(login, 303);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|logos/).*)"],
};
