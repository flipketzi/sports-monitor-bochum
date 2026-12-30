import { z } from "zod";

/**
 * Konfiguration einer Active-Court-Facility (forumedia). Ein „Typ“ (`type_id`) fasst
 * die Plätze einer Anlage zusammen, z. B. die Halle.
 *
 * Beispiel: `{ provider: "activecourt", origin: "https://tennishalle-harpen.de", typeId: 1 }`
 */
export const activeCourtSourceSchema = z.strictObject({
  provider: z.literal("activecourt"),
  origin: z
    .string()
    .regex(/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/, "origin muss die Form https://<host> haben"),
  typeId: z.int().positive().default(1),
  /** Spalten, die keine Tennisplätze sind (werden ignoriert). */
  ignoreCourts: z.array(z.string().min(1)).optional(),
});

export type ActiveCourtSource = z.infer<typeof activeCourtSourceSchema>;
