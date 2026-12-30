import { cookies } from "next/headers";
import { FAVORITES_COOKIE, parseFavorites, type Favorites } from "@/domain/favorites";

/** Favoriten des aktuellen Browsers (Cookie, nur lokal). */
export async function readFavorites(): Promise<Favorites> {
  return parseFavorites((await cookies()).get(FAVORITES_COOKIE)?.value);
}
