import { z } from "zod";
import type { Occupancy } from "@/domain/model";
import { parseTime, type IsoDate } from "@/domain/time";
import { UnexpectedFormatError } from "../errors";
import { toEbusyDate } from "./dates";

/**
 * Nur die technisch benötigten Felder. `z.object` verwirft alle anderen Felder –
 * insbesondere `text`, `shortText`, `additionalPlayers` (können Namen enthalten).
 * Datensparsamkeit ist damit strukturell garantiert.
 */
const reservationSchema = z.object({
  court: z.number().int(),
  date: z.string(),
  fromTime: z.string(),
  toTime: z.string(),
  blocking: z.boolean().nullish(),
  blocksRelatedCourts: z.boolean().nullish(),
});

const responseSchema = z.object({
  reservations: z.array(reservationSchema),
  courtRelations: z
    .array(z.object({ court: z.number().int(), relatedCourts: z.array(z.number().int()) }))
    .nullish(),
});

/**
 * Wandelt die eBuSy-Belegungsantwort in neutrale Belegungen für `date` um.
 * Belegungen anderer Tage (eBuSy liefert teils den Folgetag mit) werden verworfen;
 * Buchungen, die verbundene Plätze mitblockieren, werden auf diese übertragen.
 */
export function parseReservations(json: unknown, date: IsoDate): Occupancy[] {
  const parsed = responseSchema.safeParse(json);
  if (!parsed.success) {
    throw new UnexpectedFormatError("eBuSy: unerwartetes Belegungsformat", { cause: parsed.error });
  }
  const { reservations, courtRelations } = parsed.data;
  const related = new Map(courtRelations?.map((r) => [r.court, r.relatedCourts]) ?? []);
  const ebusyDate = toEbusyDate(date);

  return reservations
    .filter((reservation) => reservation.date === ebusyDate)
    .flatMap((reservation) => {
      const start = parseTime(reservation.fromTime);
      let end = parseTime(reservation.toTime);
      if (end <= start) end += 24 * 60;
      const kind = reservation.blocking ? "blocking" : "booking";
      const courts = [reservation.court];
      if (reservation.blocksRelatedCourts !== false)
        courts.push(...(related.get(reservation.court) ?? []));
      return courts.map((court): Occupancy => ({ courtId: String(court), start, end, kind }));
    });
}
