import type { Metadata } from "next";
import { Suspense } from "react";
import { WeekRow, WeekRowLoading, WeekView } from "@/components/WeekView";
import { arrange } from "@/domain/arrange";
import { MAX_DAYS_AHEAD, parseQuery } from "@/domain/query";
import { weekClubs, weekDates } from "@/domain/week";
import { getAvailabilityService } from "@/server/container";
import { readFavorites } from "@/server/favorites";
import { readStartPoint } from "@/server/start-point";
import { setStartPointAction } from "../start-point/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Wochenübersicht – Tennis Bochum" };

interface WeekPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function WeekPage({ searchParams }: WeekPageProps) {
  const service = getAvailabilityService();
  const today = service.today();
  const query = parseQuery(await searchParams, today);
  const dates = weekDates(today, MAX_DAYS_AHEAD);
  const { places } = service.registry;
  const [favorites, start] = await Promise.all([readFavorites(), readStartPoint(places)]);
  const matching = weekClubs(service.registry.clubs, query, (facility) =>
    service.hasLiveData(facility, dates),
  );
  const pick = (clubs: typeof matching.live) =>
    arrange(clubs, query, { favorites, start }, { id: (club) => club.id, geo: (club) => club.geo });
  const clubs = pick(matching.live);
  const withoutData = pick(matching.withoutData);

  // Erst vorladen (meldet die Tage synchron an), dann pro Tag laden – Zeilen erscheinen,
  // sobald ihr Tag fertig ist.
  void service.prefetchDays(dates);
  return (
    <WeekView
      query={query}
      today={today}
      clubs={clubs}
      withoutData={withoutData}
      favorites={favorites}
      location={{ start, places, setStart: setStartPointAction }}
    >
      {dates.map((date) => (
        <Suspense
          key={date}
          fallback={
            <WeekRowLoading date={date} today={today} columns={clubs.map((club) => club.id)} />
          }
        >
          <WeekRow
            date={date}
            today={today}
            clubs={clubs}
            query={query}
            load={service.getDay(date)}
          />
        </Suspense>
      ))}
    </WeekView>
  );
}
