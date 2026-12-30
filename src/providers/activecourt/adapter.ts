import type { ProviderAdapter } from "../types";
import { parseDay } from "./parse-day";
import { dayUrl } from "./urls";

/**
 * Active-Court (forumedia): serverseitig gerenderte Tagesansicht mit Datumsparameter –
 * ein Request pro Tag, keine Sitzung nötig.
 */
export const activeCourtAdapter: ProviderAdapter<"activecourt"> = {
  provider: "activecourt",

  bookingUrl: (source, date) => dayUrl(source, date),
  bookingUrlHasDate: true,

  async fetchDay(source, date, ctx) {
    const response = await ctx.http.get(dayUrl(source, date));
    return parseDay(response.body, date, source.ignoreCourts);
  },
};
