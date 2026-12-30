import type { BookAndPlaySource } from "./source";

export const BOOKANDPLAY_ORIGIN = "https://www.bookandplay.de";
const APP_PATH = "/cgi-bin/WebObjects/BookAndPlay.woa";

/** Einstiegsseite eines Vereins – zeigt den heutigen Tag und dient als Buchungslink. */
export function entryUrl(source: BookAndPlaySource): string {
  const url = new URL(`${APP_PATH}/wa/platz_buchen`, BOOKANDPLAY_ORIGIN);
  url.searchParams.set("id", source.clubId);
  return url.toString();
}

/** Absolute URL zu einem (relativen) Ajax-Pfad aus der Seite. */
export function absoluteUrl(path: string): string {
  return new URL(path, BOOKANDPLAY_ORIGIN).toString();
}

/**
 * URL einer `AUL.update(container, {}, elementID)`-Aktion (Project Wonder):
 * der letzte Pfadteil der Ajax-URL wird durch die elementID ersetzt.
 */
export function updateLinkUrl(container: string, elementId: string): string {
  return absoluteUrl(`${APP_PATH}/ajax/${elementId}?_u=${encodeURIComponent(container)}`);
}
