"use client";

import { OutingPlanner } from "@/components/OutingPlanner";
import { ReportPollution } from "@/components/ReportPollution";
import { PageHeader } from "@/components/ui/PageHeader";
import { ActivityAdvice } from "@/components/health/ActivityAdvice";
import { EmergencyLinks, MaskGuide, WhenToGetHelp } from "@/components/health/HelpCards";
import { householdTier } from "@/lib/air/activities";
import { useLiveAir } from "@/lib/airContext";
import { useProfile } from "@/lib/profile/store";

/** Health & help: what to do right now, when to get help, emergency numbers and a mask guide. */
export function HealthView() {
  const air = useLiveAir();
  const { profile } = useProfile();
  const mostAtRisk = householdTier(profile.members);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Health & help"
        subtitle="What is safe to do right now, the best time to go out, how to report pollution, and when to get medical help. General guidance, not medical advice."
      />

      <EmergencyLinks lat={profile.location.lat} lon={profile.location.lon} place={profile.location.name} />

      <ActivityAdvice air={air} initialTier={mostAtRisk} />

      {air.status === "ready" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <OutingPlanner air={air.data} lang={profile.language} />
          <ReportPollution
            place={profile.location.name}
            aqi={air.data.station?.aqi ?? air.data.current.aqi}
          />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <WhenToGetHelp />
        <MaskGuide />
      </div>
    </div>
  );
}
