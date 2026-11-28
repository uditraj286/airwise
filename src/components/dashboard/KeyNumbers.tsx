"use client";

import { ChangeChip, StatCard } from "@/components/cards/StatCard";
import { Unit } from "@/components/ui/Unit";
import { useT } from "@/i18n/useT";
import { timesWhoGuideline } from "@/lib/air/aqi";
import { pctChange } from "@/lib/air/trends";
import type { DashboardModel } from "@/lib/dashboard";
import { stationCountText } from "@/lib/dashboard";
import type { StationReading } from "@/lib/types";

/** The four headline cards: AQI now, fine particles, smoke the plan avoids, and steps done. */
export function KeyNumbers({
  model,
  aqi,
  aqiLabel,
  category,
  station,
  planBuilt,
}: {
  model: DashboardModel;
  aqi: number;
  aqiLabel: string;
  category: string;
  station: StationReading | undefined;
  planBuilt: boolean;
}) {
  const t = useT();
  const { data, yesterday, potential, achieved, doneIds, plannedIds } = model;
  return (
    <section aria-label="Key numbers" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 [&>*]:min-w-0">
      <StatCard
        hero
        title={aqiLabel}
        value={aqi}
        unit={category}
        href="/#air-now"
        linkLabel="See what is in your air"
        foot={
          station ? (
            stationCountText(station.count)
          ) : (
            <>
              <ChangeChip hero value={pctChange(data.current.aqi, yesterday?.aqi)} />
              {t("vs_yesterday")}
            </>
          )
        }
      />
      <StatCard
        title={t("kpi_pm25")}
        value={Math.round(data.current.pm25)}
        unit={<Unit />}
        href="/#air-now"
        linkLabel="See fine smoke details"
        foot={
          <>
            <ChangeChip value={pctChange(data.current.pm25, yesterday?.pm25)} />
            <span className="font-medium text-bad">{`${timesWhoGuideline(data.current.pm25)}${t("who_times")}`}</span>
          </>
        }
      />
      <StatCard
        title={t("kpi_cut")}
        value={Math.round(potential.exposureReductionPct)}
        suffix="%"
        href="/plan"
        linkLabel="Open today's plan"
        foot={`≈ ${potential.cigarettesAvoidedPerDay} ${t("cig_day")}`}
      />
      <StatCard
        title="Steps done today"
        value={doneIds.length}
        unit={`of ${plannedIds.length}`}
        href="/plan"
        linkLabel="Open today's plan"
        foot={
          planBuilt
            ? `${Math.round(achieved.exposureReductionPct)}% less smoke breathed so far`
            : "Open the plan to build today's steps"
        }
      />
    </section>
  );
}
