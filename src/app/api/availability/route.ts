import { applyQuery } from "@/domain/filters";
import { clampDate, parseQuery } from "@/domain/query";
import { isIsoDate } from "@/domain/time";
import { getAvailabilityService } from "@/server/container";

export const dynamic = "force-dynamic";

/**
 * GET /api/availability?date=YYYY-MM-DD&from=18&to=21&kind=indoor&guests=all&min=60
 * Liefert die gefilterte Tagesübersicht als JSON (gleiche Parameter wie die Startseite).
 */
export async function GET(request: Request): Promise<Response> {
  const service = getAvailabilityService();
  const today = service.today();
  const params = new URL(request.url).searchParams;

  const date = params.get("date");
  if (date !== null && (!isIsoDate(date) || clampDate(date, today) !== date)) {
    return Response.json(
      { error: "Parameter 'date' muss ein Datum (YYYY-MM-DD) zwischen heute und +14 Tagen sein." },
      { status: 400 },
    );
  }

  const query = parseQuery(params, today);
  const day = applyQuery(await service.getDay(query.date), query);
  return Response.json({ query, ...day }, { headers: { "Cache-Control": "no-store" } });
}
