import type { Metadata } from "next";
import { StatusView } from "@/components/StatusView";
import { getAvailabilityService } from "@/server/container";
import { checkSourcesNow } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Status der Quellen – Tennis Bochum" };

export default function StatusPage() {
  const service = getAvailabilityService();
  return (
    <StatusView
      sources={service.sourceStatus()}
      timeZone={service.registry.timeZone}
      checkAction={checkSourcesNow}
    />
  );
}
