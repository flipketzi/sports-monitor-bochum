import { z } from "zod";

/**
 * Konfiguration einer eBuSy-Facility (ein „Modul“ = eine Platzgruppe, z. B. Halle).
 *
 * Beispiel: `{ provider: "ebusy", host: "tc-suedpark.ebusy.de", path: "/court-module/1348" }`
 */
export const ebusySourceSchema = z.strictObject({
  provider: z.literal("ebusy"),
  host: z.string().regex(/^[a-z0-9-]+\.ebusy\.de$/, "host muss die Form <verein>.ebusy.de haben"),
  path: z
    .string()
    .regex(/^\/[a-z0-9\-/]*[a-z0-9]$/i, "path muss mit / beginnen, z. B. /court-module/123"),
});

export type EbusySource = z.infer<typeof ebusySourceSchema>;
