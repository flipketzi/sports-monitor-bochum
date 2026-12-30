export type LogMeta = Record<string, string | number | boolean | undefined>;

/**
 * Minimale Logger-Schnittstelle. Wichtig: Es werden nie Inhalte aus Buchungsdaten geloggt,
 * nur technische Metadaten (Verein, Facility, Fehlerart).
 */
export interface Logger {
  info(message: string, meta?: LogMeta): void;
  warn(message: string, meta?: LogMeta): void;
}

export const consoleLogger: Logger = {
  info: (message, meta) => console.info(`[sports-monitor] ${message}`, meta ?? ""),
  warn: (message, meta) => console.warn(`[sports-monitor] ${message}`, meta ?? ""),
};

export const silentLogger: Logger = { info: () => {}, warn: () => {} };
