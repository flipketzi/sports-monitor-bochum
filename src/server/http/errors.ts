/** Fehler beim HTTP-Zugriff auf eine externe Quelle. */
export class HttpError extends Error {
  override readonly name = "HttpError";
  constructor(
    readonly status: number,
    readonly url: string,
  ) {
    super(`HTTP ${status} für ${url}`);
  }

  /** Lohnt sich ein erneuter Versuch? (Serverfehler, Rate-Limit) */
  get retryable(): boolean {
    return this.status >= 500 || this.status === 429;
  }
}

export class TimeoutError extends Error {
  override readonly name = "TimeoutError";
  constructor(readonly url: string) {
    super(`Zeitüberschreitung für ${url}`);
  }
}

export class NetworkError extends Error {
  override readonly name = "NetworkError";
  constructor(
    readonly url: string,
    cause: unknown,
  ) {
    super(`Netzwerkfehler für ${url}`, { cause });
  }
}
