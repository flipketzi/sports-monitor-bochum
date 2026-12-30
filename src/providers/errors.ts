export type ProviderErrorCode = "login-required" | "unexpected-format" | "out-of-range";

/** Fachlicher Fehler eines Provider-Adapters. */
export class ProviderError extends Error {
  override readonly name: string = "ProviderError";
  constructor(
    readonly code: ProviderErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
  }
}

/** Die Plattform zeigt die Belegung nur angemeldeten Nutzern. */
export class LoginRequiredError extends ProviderError {
  override readonly name = "LoginRequiredError";
  constructor(url: string) {
    super("login-required", `Login erforderlich: ${url}`);
  }
}

/** Die Antwort hat nicht die erwartete Struktur (Plattform wurde vermutlich geändert). */
export class UnexpectedFormatError extends ProviderError {
  override readonly name = "UnexpectedFormatError";
  constructor(message: string, options?: ErrorOptions) {
    super("unexpected-format", message, options);
  }
}
