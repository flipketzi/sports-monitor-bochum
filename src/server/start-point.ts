import { cookies } from "next/headers";
import type { Place } from "@/config/schema";
import { parseStartPoint, START_COOKIE, type StartPoint } from "@/domain/geo";

/** Startpunkt des aktuellen Browsers (Cookie, nur lokal). */
export async function readStartPoint(places: readonly Place[]): Promise<StartPoint | undefined> {
  return parseStartPoint((await cookies()).get(START_COOKIE)?.value, places);
}
