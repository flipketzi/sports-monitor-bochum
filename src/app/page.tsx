import { AvailabilityView } from "@/components/AvailabilityView";
import { arrangeDay } from "@/domain/arrange";
import { applyQuery } from "@/domain/filters";
import { parseQuery } from "@/domain/query";
import { getAvailabilityService, getRainForecast } from "@/server/container";
import { readFavorites } from "@/server/favorites";
import { readStartPoint } from "@/server/start-point";
import { toggleFavoriteAction } from "./favorites/actions";
import { setStartPointAction } from "./start-point/actions";

// Immer frisch rendern; Zwischenspeicherung übernimmt der Service-Cache.
export const dynamic = "force-dynamic";

interface HomeProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function Home({ searchParams }: HomeProps) {
  const service = getAvailabilityService();
  const { places, timeZone } = service.registry;
  const today = service.today();
  const query = parseQuery(await searchParams, today);
  const [favorites, start, schedule, rain] = await Promise.all([
    readFavorites(),
    readStartPoint(places),
    service.getDay(query.date),
    getRainForecast().forDay(query.date),
  ]);
  const day = arrangeDay(applyQuery(schedule, query), query, { favorites, start });
  return (
    <AvailabilityView
      day={day}
      query={query}
      today={today}
      timeZone={timeZone}
      favorites={{ favorites, toggle: toggleFavoriteAction }}
      location={{ start, places, setStart: setStartPointAction }}
      rain={rain}
    />
  );
}
