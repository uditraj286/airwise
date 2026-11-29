"use client";

import { ArrowRight, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo } from "react";
import { CountdownCard } from "@/components/cards/CountdownCard";
import { HouseholdCard } from "@/components/cards/HouseholdCard";
import { NextStepCard } from "@/components/cards/NextStepCard";
import { PlanListCard } from "@/components/cards/PlanListCard";
import { ProgressGauge } from "@/components/cards/ProgressGauge";
import { WeekBars } from "@/components/cards/WeekBars";
import { KeyNumbers } from "@/components/dashboard/KeyNumbers";
import { ReadingStrip } from "@/components/dashboard/ReadingStrip";
import { WeekImpact } from "@/components/dashboard/WeekImpact";
import {
  AirMixCard,
  DayTimeline,
  Glossary,
  PlacesCard,
  StationsCard,
  TrendCard,
} from "@/components/dashboard/lazyCards";
import { ShareButton } from "@/components/ShareButton";
import { PageHeader, PillLink, pillSecondary } from "@/components/ui/PageHeader";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { StatusPanel } from "@/components/ui/StatusPanel";
import { categoryLabel } from "@/i18n/dict";
import { useT } from "@/i18n/useT";
import { aqiCategory } from "@/lib/air/aqi";
import { isGenericPlaceName } from "@/lib/air/place";
import { sourcesFor } from "@/lib/air/sources";
import { DISPERSION_TEXT } from "@/lib/air/weather";
import { useLiveAir } from "@/lib/airContext";
import { dashboardModel, greeting } from "@/lib/dashboard";
import { useWeekSummary } from "@/lib/firebase/hooks";
import { useDoneActions, useProfile } from "@/lib/profile/store";
import { useCachedPlan } from "@/lib/usePlan";

/** Overview page in the reference layout, filled with live air data and the household's own numbers. */
export function Dashboard() {
  const t = useT();
  const { profile, isDemo, save } = useProfile();
  const air = useLiveAir();
  const plan = useCachedPlan(profile);
  const { done, toggle } = useDoneActions();
  const week = useWeekSummary(done.join(","));

  const model = useMemo(
    () => (air.status === "ready" ? dashboardModel(profile, air.data, plan, done) : null),
    [air.status, air.data, profile, plan, done],
  );

  // Shared GPS shows up as "My location"; once the server has named the place, remember it in the profile.
  const placeName = air.status === "ready" ? air.data.location.name : profile.location.name;
  useEffect(() => {
    if (!isDemo && isGenericPlaceName(profile.location.name) && !isGenericPlaceName(placeName)) {
      save({ ...profile, location: { ...profile.location, name: placeName } });
    }
  }, [isDemo, placeName, profile, save]);
  const shortPlace = placeName.split(",")[0] ?? placeName;

  // A stale or failed refresh shows the model reading instead of an old station value.
  const outdated = Boolean(air.refreshError || air.data?.stale);
  const station = outdated ? undefined : air.data?.station;
  const aqi = station?.aqi ?? air.data?.current.aqi ?? 0;
  const category = categoryLabel(profile.language, aqiCategory(aqi));
  let aqiLabel = t("kpi_aqi");
  if (station) aqiLabel = "Air quality now (AQI)";
  else if (air.data?.source === "google") aqiLabel = "India AQI";
  const firstName = profile.members[0]?.name ?? "there";
  const dispersion = model?.data.weather ? ` ${DISPERSION_TEXT[model.data.weather.dispersion]}.` : "";

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting(model?.localHour ?? new Date().getHours())}, ${firstName}`}
        subtitle={
          model
            ? `${category} air in ${shortPlace} right now.${dispersion}`
            : `Live air for ${shortPlace}, explained for your family.`
        }
        actions={
          <>
            <PillLink href="/plan">
              {t("view_plan")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </PillLink>
            <ShareButton />
            <button
              type="button"
              onClick={air.retry}
              disabled={air.refreshing || air.status === "loading"}
              className={pillSecondary}
            >
              <RefreshCw
                className={`h-4 w-4 ${air.refreshing ? "motion-safe:animate-spin" : ""}`}
                aria-hidden="true"
              />
              {air.refreshing ? "Updating…" : "Update data"}
            </button>
          </>
        }
      />

      {profile.sample && <SampleBanner />}
      {air.status === "loading" && <DashboardSkeleton />}
      {air.status === "error" && (
        <StatusPanel
          kind="error"
          message="Air quality unavailable. Try again shortly."
          onRetry={air.retry}
          retryLabel={t("retry")}
        />
      )}

      {model && (
        <>
          <KeyNumbers
            model={model}
            aqi={aqi}
            aqiLabel={aqiLabel}
            category={category}
            station={station}
            planBuilt={Boolean(plan)}
          />

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 [&>*]:min-w-0">
            <div className="md:col-span-2">
              <WeekBars air={model.data} lang={profile.language} />
            </div>
            <NextStepCard plan={plan} done={done} localHour={model.localHour} onDone={toggle} />
            <PlanListCard plan={plan} done={done} />
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 [&>*]:min-w-0">
            <div className="md:col-span-2">
              <HouseholdCard members={profile.members} air={model.data} />
            </div>
            <ProgressGauge
              done={model.doneIds.length}
              todo={Math.max(0, model.plannedIds.length - model.doneIds.length - model.later)}
              later={model.later}
            />
            <CountdownCard outlook={model.outlook} />
          </div>

          <div className="grid gap-4 xl:grid-cols-2 [&>*]:min-w-0">
            <PlacesCard />
            <StationsCard lat={profile.location.lat} lon={profile.location.lon} lang={profile.language} />
          </div>

          <DayTimeline air={model.data} />

          <div id="air-now" className="grid scroll-mt-6 gap-4 xl:grid-cols-[1.15fr_1fr] [&>*]:min-w-0">
            <TrendCard air={model.data} lang={profile.language} />
            <div className="flex flex-col gap-4">
              <AirMixCard air={model.data} sources={sourcesFor(placeName)} />
              <WeekImpact week={week} model={model} />
            </div>
          </div>

          <Glossary />
          <ReadingStrip data={model.data} station={station} outdated={outdated} air={air} />
        </>
      )}
    </div>
  );
}

function SampleBanner() {
  return (
    <div className="animate-in flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand/25 bg-brand/5 px-4 py-3 text-label">
      <p>
        You&apos;re looking at a sample family in New Delhi. Set up your own household to see your air and
        your plan.
      </p>
      <Link
        href="/setup"
        className="whitespace-nowrap rounded-full bg-brand px-4 py-1.5 font-medium text-onbrand transition-colors hover:bg-brand-strong"
      >
        Set up my household
      </Link>
    </div>
  );
}
