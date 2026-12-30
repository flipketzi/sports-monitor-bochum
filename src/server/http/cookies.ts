/**
 * Minimaler Cookie-Speicher für eine einzelne Sitzung bei einem Anbieter.
 * Merkt sich nur Name und Wert; Domain/Pfad/Ablauf sind für unseren kurzen,
 * hostgebundenen Einsatz nicht nötig.
 */
export class CookieJar {
  private readonly cookies = new Map<string, string>();

  /** Übernimmt Werte aus `Set-Cookie`-Headern; leere Werte löschen den Cookie. */
  store(setCookieHeaders: readonly string[]): void {
    for (const header of setCookieHeaders) {
      const pair = header.split(";", 1)[0] ?? "";
      const separator = pair.indexOf("=");
      if (separator <= 0) continue;
      const name = pair.slice(0, separator).trim();
      const value = pair.slice(separator + 1).trim();
      if (value) this.cookies.set(name, value);
      else this.cookies.delete(name);
    }
  }

  /** Wert für den `Cookie`-Request-Header (leer, wenn keine Cookies vorhanden). */
  header(): string {
    return [...this.cookies].map(([name, value]) => `${name}=${value}`).join("; ");
  }
}
