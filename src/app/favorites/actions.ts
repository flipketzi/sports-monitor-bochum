"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import {
  FAVORITES_COOKIE,
  parseFavorites,
  serializeFavorites,
  toggleFavorite,
} from "@/domain/favorites";
import { getAvailabilityService } from "@/server/container";
import { requireAccess } from "@/server/require-access";

const ONE_YEAR_S = 365 * 24 * 60 * 60;

/** Stern am Verein: nimmt ihn in die Favoriten auf bzw. entfernt ihn wieder. */
export async function toggleFavoriteAction(clubId: string): Promise<void> {
  await requireAccess();
  const known = getAvailabilityService().registry.clubs.some((club) => club.id === clubId);
  if (!known) return;
  const store = await cookies();
  const next = toggleFavorite(parseFavorites(store.get(FAVORITES_COOKIE)?.value), clubId);
  store.set(FAVORITES_COOKIE, serializeFavorites(next), {
    path: "/",
    maxAge: ONE_YEAR_S,
    sameSite: "lax",
    httpOnly: true,
  });
  revalidatePath("/", "layout");
}
