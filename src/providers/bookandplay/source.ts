import { z } from "zod";

/**
 * Konfiguration einer BookAndPlay-Facility.
 *
 * BookAndPlay gruppiert Plätze in Reitern („Tennishalle“, „Außenplätze“ …). Eine Facility
 * entspricht einem Reiter. Ohne `tab` wird der beim Öffnen ausgewählte Reiter verwendet –
 * das ist nur sinnvoll, wenn der Verein genau einen Reiter hat.
 *
 * Beispiel: `{ provider: "bookandplay", clubId: "WTV-3163", tab: "Tennishalle" }`
 */
export const bookAndPlaySourceSchema = z.strictObject({
  provider: z.literal("bookandplay"),
  clubId: z.string().regex(/^[A-Z]+-\d+$/, "clubId hat die Form WTV-1234"),
  tab: z.string().min(1).optional(),
  /** Spalten, die keine Tennisplätze sind (z. B. "Bouleplatz"). */
  ignoreCourts: z.array(z.string().min(1)).optional(),
});

export type BookAndPlaySource = z.infer<typeof bookAndPlaySourceSchema>;
