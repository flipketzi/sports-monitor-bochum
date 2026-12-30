import type { IsoDate } from "@/domain/time";

/** `2027-01-07` → `01/07/2027` (Datumsformat der eBuSy-URLs und -Daten). */
export function toEbusyDate(date: IsoDate): string {
  const [year, month, day] = date.split("-");
  return `${month}/${day}/${year}`;
}
