import { z } from "zod";
import { isIsoDate } from "@/domain/time";
import { facilitySourceSchema } from "./sources";

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "nur Kleinbuchstaben, Ziffern und -");

const monthDay = z
  .string()
  .regex(/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, "Format MM-TT, z. B. 04-15")
  .refine((value) => isIsoDate(`2024-${value}`), "kein gültiges Datum");

/**
 * Saison als wiederkehrender Zeitraum (inklusive). Darf über den Jahreswechsel gehen,
 * z. B. Hallensaison `{ from: "10-01", to: "04-30" }`.
 */
export const seasonSchema = z.strictObject({ from: monthDay, to: monthDay });

export const guestAccessSchema = z.enum(["yes", "with-member", "no", "unknown"]);

export const guestPolicySchema = z.strictObject({
  /**
   * yes: Nichtmitglieder können allein buchen · with-member: nur zusammen mit einem Mitglied ·
   * no: nur Mitglieder · unknown: nicht recherchiert/unklar
   */
  access: guestAccessSchema,
  priceEurPerHour: z.number().positive().optional(),
  registrationRequired: z.boolean().optional(),
  /** Kurzer Hinweis für die Anzeige, z. B. "Gäste 20 €/h, eBuSy-Registrierung nötig". */
  note: z.string().max(160).optional(),
});

export const facilitySchema = z.strictObject({
  id: slug,
  label: z.string().min(1),
  kind: z.enum(["indoor", "outdoor"]),
  surface: z.string().min(1).optional(),
  season: seasonSchema.optional(),
  guests: guestPolicySchema,
  source: facilitySourceSchema,
});

export const clubSchema = z.strictObject({
  id: slug,
  name: z.string().min(1),
  district: z.string().min(1),
  address: z.string().min(1).optional(),
  website: z.url().optional(),
  /** Vereinslogo unter `public/logos/`, z. B. `/logos/tc-rechen.png`. */
  logo: z
    .string()
    .regex(/^\/logos\/[a-z0-9-]+\.(png|svg|webp|jpg)$/, "logo muss unter /logos/ liegen")
    .optional(),
  phone: z.string().min(1).optional(),
  notes: z.string().optional(),
  facilities: z.array(facilitySchema).min(1),
});

function findDuplicates(values: readonly string[]): string[] {
  return [...new Set(values.filter((value, index) => values.indexOf(value) !== index))];
}

export const registrySchema = z
  .strictObject({
    city: z.string().min(1),
    timeZone: z.string().min(1),
    clubs: z.array(clubSchema).min(1),
  })
  .superRefine((registry, ctx) => {
    for (const id of findDuplicates(registry.clubs.map((club) => club.id))) {
      ctx.addIssue({ code: "custom", message: `Doppelte Vereins-ID: ${id}`, path: ["clubs"] });
    }
    registry.clubs.forEach((club, index) => {
      for (const id of findDuplicates(club.facilities.map((facility) => facility.id))) {
        ctx.addIssue({
          code: "custom",
          message: `Doppelte Facility-ID "${id}" in Verein ${club.id}`,
          path: ["clubs", index, "facilities"],
        });
      }
    });
  });

export type Season = z.infer<typeof seasonSchema>;
export type GuestAccess = z.infer<typeof guestAccessSchema>;
export type GuestPolicy = z.infer<typeof guestPolicySchema>;
export type Facility = z.infer<typeof facilitySchema>;
export type Club = z.infer<typeof clubSchema>;
export type Registry = z.infer<typeof registrySchema>;
