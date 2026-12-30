import { z } from "zod";
import bochum from "../../data/clubs/bochum.json";
import { registrySchema, type Registry } from "./schema";

/** Validiert eine Vereinsregister-Datei und liefert verständliche Fehlermeldungen. */
export function parseRegistry(input: unknown, sourceName = "registry"): Registry {
  const result = registrySchema.safeParse(input);
  if (!result.success) {
    throw new Error(
      `Ungültiges Vereinsregister (${sourceName}):\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}

let cached: Registry | undefined;

/** Das Bochumer Vereinsregister aus `data/clubs/bochum.json` (einmalig validiert). */
export function loadRegistry(): Registry {
  cached ??= parseRegistry(bochum, "data/clubs/bochum.json");
  return cached;
}
