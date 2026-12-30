"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { parsePosition, serializeStartPoint, START_COOKIE } from "@/domain/geo";
import { getAvailabilityService } from "@/server/container";
import { requireAccess } from "@/server/require-access";

const ONE_YEAR_S = 365 * 24 * 60 * 60;

/**
 * Setzt oder entfernt den Startpunkt. Formularfelder: `place` (Stadtteil-ID),
 * `lat`/`lon` (eigener Standort, wird gerundet) oder `clear`.
 */
export async function setStartPointAction(form: FormData): Promise<void> {
  await requireAccess();
  const store = await cookies();
  if (form.get("clear") !== null) {
    store.delete(START_COOKIE);
  } else {
    const placeId = form.get("place");
    const known = getAvailabilityService().registry.places.some((place) => place.id === placeId);
    const position = parsePosition(form.get("lat"), form.get("lon"));
    const value = known
      ? serializeStartPoint({ placeId: placeId as string })
      : position && serializeStartPoint(position);
    if (!value) return;
    store.set(START_COOKIE, value, {
      path: "/",
      maxAge: ONE_YEAR_S,
      sameSite: "lax",
      httpOnly: true,
    });
  }
  revalidatePath("/", "layout");
}
