import { AvailabilityView } from "@/components/AvailabilityView";
import { applyQuery } from "@/domain/filters";
import { parseQuery } from "@/domain/query";
import { getAvailabilityService } from "@/server/container";

// Immer frisch rendern; Zwischenspeicherung übernimmt der Service-Cache.
export const dynamic = "force-dynamic";

interface HomeProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function Home({ searchParams }: HomeProps) {
  const service = getAvailabilityService();
  const today = service.today();
  const query = parseQuery(await searchParams, today);
  const day = applyQuery(await service.getDay(query.date), query);
  return (
    <AvailabilityView day={day} query={query} today={today} timeZone={service.registry.timeZone} />
  );
}
