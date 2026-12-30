import { z } from "zod";
import { activeCourtSourceSchema } from "@/providers/activecourt/source";
import { bookAndPlaySourceSchema } from "@/providers/bookandplay/source";
import { ebusySourceSchema } from "@/providers/ebusy/source";

/**
 * Datenquellen einer Facility. Jede Quelle ist über `provider` unterscheidbar.
 *
 * Neue Plattform anbinden:
 *  1. Schema hier (oder im Provider-Ordner) ergänzen und in `facilitySourceSchema` aufnehmen.
 *  2. Adapter unter `src/providers/<name>/` implementieren und in `src/providers/registry.ts`
 *     registrieren.
 * Quellen ohne Adapter werden automatisch als Link-Eintrag angezeigt.
 */
const linkOnly = <P extends string>(provider: P) =>
  z.strictObject({ provider: z.literal(provider), url: z.url() });

export const tennisClubNetSourceSchema = linkOnly("tennisclubnet");

/** Keine Online-Buchung: Kontakt per Telefon/E-Mail/Website. */
export const manualSourceSchema = z.strictObject({
  provider: z.literal("manual"),
  url: z.url().optional(),
  contact: z.string().min(1).optional(),
});

export const facilitySourceSchema = z.discriminatedUnion("provider", [
  ebusySourceSchema,
  bookAndPlaySourceSchema,
  activeCourtSourceSchema,
  tennisClubNetSourceSchema,
  manualSourceSchema,
]);

export type FacilitySource = z.infer<typeof facilitySourceSchema>;
export type ProviderId = FacilitySource["provider"];
