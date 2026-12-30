import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { HttpClient, HttpRequestOptions, HttpResponse } from "@/server/http/http-client";

const FIXTURE_DIR = join(process.cwd(), "tests", "fixtures");

/** Liest eine aufgezeichnete Antwort aus `tests/fixtures/`. */
export function fixture(path: string): string {
  return readFileSync(join(FIXTURE_DIR, path), "utf8");
}

type Route = (url: URL, options: HttpRequestOptions) => Partial<HttpResponse> | Error | undefined;

/**
 * Programmierbarer HTTP-Client für Tests. Routen werden der Reihe nach geprüft;
 * die erste, die eine Antwort (oder einen Fehler) liefert, gewinnt.
 */
export class FakeHttpClient implements HttpClient {
  readonly calls: { url: string; options: HttpRequestOptions }[] = [];
  private readonly routes: Route[] = [];

  on(route: Route): this {
    this.routes.push(route);
    return this;
  }

  async get(url: string, options: HttpRequestOptions = {}): Promise<HttpResponse> {
    this.calls.push({ url, options });
    for (const route of this.routes) {
      const result = route(new URL(url), options);
      if (result instanceof Error) throw result;
      if (result) {
        return { url, status: 200, contentType: "text/html", body: "", setCookies: [], ...result };
      }
    }
    throw new Error(`FakeHttpClient: keine Route für ${url}`);
  }
}

/** Antwortet wie ein eBuSy-Server: HTML für die Modulseite, JSON für XHR-Anfragen. */
export function ebusyRoute(host: string, path: string, html: string, json: string): Route {
  return (url, options) => {
    if (url.host !== host || url.pathname !== path) return undefined;
    return options.headers?.["X-Requested-With"]
      ? { contentType: "application/json;charset=UTF-8", body: json }
      : { body: html };
  };
}
