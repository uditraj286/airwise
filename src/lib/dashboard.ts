import { dayOutlook } from "@/lib/air/dayWindows";
import { pointNear } from "@/lib/air/trends";
import { buildContext } from "@/lib/ai/context";
import type { DailyPlan } from "@/lib/ai/plan";
import { evaluatePlan } from "@/lib/impact/evaluate";
import type { Profile } from "@/lib/profile/schema";
import type { AirSnapshot } from "@/lib/types";

/** Everything the dashboard shows that is derived from the live air, the household and today's plan. */
export function dashboardModel(
  profile: Profile,
  data: AirSnapshot,
  plan: DailyPlan | null,
  done: readonly string[],
  now: Date = new Date(),
) {
  const ctx = buildContext(profile, data, now);
  // Before the plan is built, show what the top five ranked actions would achieve.
  const plannedIds = plan?.items.map((i) => i.actionId) ?? ctx.ranked.slice(0, 5).map((a) => a.id);
  const doneIds = plannedIds.filter((id) => done.includes(id));
  return {
    data,
    plannedIds,
    doneIds,
    potential: evaluatePlan(profile, ctx.day, plannedIds),
    achieved: evaluatePlan(profile, ctx.day, doneIds),
    yesterday: pointNear(data.hourly, now.getTime() - 24 * 3600_000),
    outlook: dayOutlook(data, now),
    localHour: new Date(now.getTime() + data.utcOffsetSeconds * 1000).getUTCHours(),
    later: plan?.items.filter((i) => i.slot === "this_week" && !done.includes(i.actionId)).length ?? 0,
  };
}
export type DashboardModel = ReturnType<typeof dashboardModel>;

export function greeting(hour: number): string {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  return "Good evening";
}

/** Who measured the headline reading. */
export function providerName(hasStation: boolean, source: AirSnapshot["source"] | undefined): string {
  if (hasStation) return "CPCB station · India API";
  if (source === "google") return "Google Maps";
  if (source === "open-meteo") return "Open-Meteo";
  return "Sample data";
}

/** Where the hourly data and forecast come from, for the footnote. */
export function dataSourceLabel(source: AirSnapshot["source"]): string {
  if (source === "google") return "Google Air Quality API";
  if (source === "open-meteo") return "Open-Meteo (Copernicus CAMS)";
  return "Sample data";
}

/** "Nov 28, 6:52 PM" in the place's local time (stations report in IST). */
export function readingTime(iso: string, utcOffsetSeconds: number): string {
  return new Date(Date.parse(iso) + utcOffsetSeconds * 1000).toLocaleString([], {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** "Measured by 3 CPCB stations near you". */
export const stationCountText = (count: number | undefined): string =>
  `Measured by ${count ?? 1} CPCB ${count && count > 1 ? "stations" : "station"} near you`;
