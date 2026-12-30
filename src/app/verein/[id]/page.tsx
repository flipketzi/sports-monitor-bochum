import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ClubDetailView, ClubWeekRow } from "@/components/ClubDetailView";
import { WeekRowLoading } from "@/components/WeekView";
import { applyQuery } from "@/domain/filters";
import { MAX_DAYS_AHEAD, parseQuery } from "@/domain/query";
import { weekDates } from "@/domain/week";
import { getAvailabilityService, getRainForecast } from "@/server/container";
import { readFavorites } from "@/server/favorites";
import { readStartPoint } from "@/server/start-point";
import { toggleFavoriteAction } from "../../favorites/actions";

export const dynamic = "force-dynamic";

interface ClubPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function findClub(id: string) {
  return getAvailabilityService().registry.clubs.find((club) => club.id === id);
}

export async function generateMetadata({ params }: ClubPageProps): Promise<Metadata> {
  const club = findClub((await params).id);
  return { title: club ? `${club.name} – Tennis Bochum` : "Verein nicht gefunden" };
}

export default async function ClubPage({ params, searchParams }: ClubPageProps) {
  const club = findClub((await params).id);
  if (!club) notFound();

  const service = getAvailabilityService();
  const today = service.today();
  // Auf der Vereinsseite zählen alle Anlagen – Platzart- und Gastfilter gelten hier nicht.
  const query = { ...parseQuery(await searchParams, today), kind: "all", guests: "all" } as const;
  const scope = { clubIds: [club.id] };
  const dates = weekDates(today, MAX_DAYS_AHEAD);

  void service.prefetchDays(dates, scope);
  const [schedule, rain] = await Promise.all([
    service.getDay(query.date, scope),
    getRainForecast().forDay(query.date),
  ]);
  const day = applyQuery(schedule, query).clubs[0];
  return (
    <ClubDetailView
      club={club}
      day={day}
      query={query}
      today={today}
      timeZone={service.registry.timeZone}
      favorites={{ favorites: await readFavorites(), toggle: toggleFavoriteAction }}
      start={await readStartPoint(service.registry.places)}
      rain={rain}
    >
      {dates.map((date) => (
        <Suspense
          key={date}
          fallback={
            <WeekRowLoading
              date={date}
              today={today}
              columns={club.facilities.map((facility) => facility.id)}
            />
          }
        >
          <ClubWeekRow
            club={club}
            date={date}
            today={today}
            query={query}
            load={service.getDay(date, scope)}
          />
        </Suspense>
      ))}
    </ClubDetailView>
  );
}
