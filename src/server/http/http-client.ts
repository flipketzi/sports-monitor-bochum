import { HttpError, NetworkError, TimeoutError } from "./errors";
import { realSleep, type RateLimiter, type Sleep } from "./rate-limiter";

export interface HttpRequestOptions {
  headers?: Record<string, string>;
}

export interface HttpResponse {
  /** Endgültige URL nach Weiterleitungen. */
  url: string;
  status: number;
  contentType: string;
  body: string;
  /** Rohwerte aller `Set-Cookie`-Header (für Anbieter mit Session, siehe `CookieJar`). */
  setCookies: string[];
}

/** Abstraktion für ausgehende Anfragen – in Tests einfach zu ersetzen. */
export interface HttpClient {
  get(url: string, options?: HttpRequestOptions): Promise<HttpResponse>;
}

export interface FetchHttpClientOptions {
  userAgent: string;
  timeoutMs: number;
  /** Anzahl zusätzlicher Versuche bei Netzwerk-/Serverfehlern. */
  retries: number;
  retryDelayMs: number;
  rateLimiter?: RateLimiter;
  fetch?: typeof fetch;
  sleep?: Sleep;
}

export class FetchHttpClient implements HttpClient {
  private readonly fetchFn: typeof fetch;
  private readonly sleep: Sleep;

  constructor(private readonly options: FetchHttpClientOptions) {
    this.fetchFn = options.fetch ?? globalThis.fetch.bind(globalThis);
    this.sleep = options.sleep ?? realSleep;
  }

  async get(url: string, requestOptions: HttpRequestOptions = {}): Promise<HttpResponse> {
    const host = new URL(url).host;
    const { retries, retryDelayMs } = this.options;

    for (let attempt = 0; ; attempt++) {
      const isLastAttempt = attempt >= retries;
      await this.options.rateLimiter?.acquire(host);
      try {
        return await this.request(url, requestOptions);
      } catch (error) {
        const retryable = !(error instanceof HttpError) || error.retryable;
        if (!retryable || isLastAttempt) throw error;
        await this.sleep(retryDelayMs * (attempt + 1));
      }
    }
  }

  private async request(url: string, { headers = {} }: HttpRequestOptions): Promise<HttpResponse> {
    let response: Response;
    try {
      response = await this.fetchFn(url, {
        headers: { "User-Agent": this.options.userAgent, "Accept-Language": "de-DE", ...headers },
        redirect: "follow",
        signal: AbortSignal.timeout(this.options.timeoutMs),
      });
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError") throw new TimeoutError(url);
      throw new NetworkError(url, error);
    }
    if (!response.ok) throw new HttpError(response.status, url);
    return {
      url: response.url || url,
      status: response.status,
      contentType: response.headers.get("content-type") ?? "",
      body: await response.text(),
      setCookies: response.headers.getSetCookie(),
    };
  }
}
