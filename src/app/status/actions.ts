"use server";

import { revalidatePath } from "next/cache";
import { getAvailabilityService } from "@/server/container";

/** „Jetzt alle prüfen“: fragt alle Quellen einmal am Cache vorbei ab. */
export async function checkSourcesNow(): Promise<void> {
  await getAvailabilityService().checkSources();
  revalidatePath("/status");
}
