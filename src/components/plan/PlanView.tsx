"use client";

import { ShareButton } from "@/components/ShareButton";
import { PageHeader, pillPrimary } from "@/components/ui/PageHeader";
import { spellOutUnits } from "@/lib/units";
import { Glossary } from "@/components/cards/Glossary";
import { HeartPulse, RefreshCw, Sparkles } from "lucide-react";
import { CommunityCard } from "@/components/plan/CommunityCard";
import { MemberBars } from "@/components/plan/MemberBars";
import { PlanImpactStats } from "@/components/plan/PlanImpactStats";
import { SlotTimeline } from "@/components/plan/SlotTimeline";
import { Card } from "@/components/ui/Card";
import { PlanSkeleton } from "@/components/ui/Skeleton";
import { StatusPanel } from "@/components/ui/StatusPanel";
import { countDone, groupBySlot } from "@/lib/plan/groups";
import { useDoneActions, useProfile } from "@/lib/profile/store";
import { usePlan } from "@/lib/usePlan";
import { runInBackground } from "@/lib/async";

/** Today's plan as a timeline, with verified impact numbers, per-person dose bars, health note and community card. */
export function PlanView() {
  const { profile } = useProfile();
  const state = usePlan(profile, { auto: true });
  const { done, toggle } = useDoneActions();
  const names = Object.fromEntries(profile.members.map((m) => [m.id, m.name]));

  const header = (actions?: React.ReactNode, subtitle?: string) => (
    <PageHeader
      title="Today's plan"
      subtitle={
        subtitle ??
        `Steps for your household in ${profile.location.name.split(",")[0]}, timed to the cleanest and smokiest hours.`
      }
      actions={actions}
    />
  );
  if (state.status === "idle" || state.status === "loading") {
    return (
      <div className="space-y-6">
        {header()}
        <PlanSkeleton message="Reading today's air and building your family's plan" />
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <div className="space-y-6">
        {header()}
        <StatusPanel kind="error" message={state.error} onRetry={() => runInBackground(state.generate())} />
      </div>
    );
  }

  const { plan } = state;
  const doneCount = countDone(plan.items, done);
  const groups = groupBySlot(plan.items);

  return (
    <div className="space-y-6">
      {header(
        <>
          <button type="button" onClick={() => runInBackground(state.generate())} className={pillPrimary}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            New plan
          </button>
          <ShareButton />
        </>,
        spellOutUnits(plan.headline),
      )}
      <Card className="animate-in">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <p className="flex items-center gap-1.5 text-caption text-muted">
              <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              {plan.source === "gemini"
                ? `Written by Gemini for ${plan.air.location}`
                : `Built from today's data for ${plan.air.location}`}{" "}
              · numbers from AirWise&apos;s impact model
            </p>
            <p className="mt-2 text-[15px]">{spellOutUnits(plan.summary)}</p>
            {plan.generatedAt && (
              <p className="mt-2 text-caption text-muted">
                Plan updated{" "}
                <time dateTime={plan.generatedAt}>
                  {new Date(plan.generatedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                </time>
              </p>
            )}
            <p className="mt-3 flex flex-wrap gap-2 text-label">
              <span className="rounded-full bg-aqi-good/10 px-3 py-1">
                Lower particle levels: <strong className="font-medium">{plan.air.bestWindow}</strong>
              </span>
              <span className="rounded-full bg-aqi-very-poor/10 px-3 py-1">
                Stay in: <strong className="font-medium">{plan.air.peakWindows}</strong>
              </span>
            </p>
          </div>
        </div>
      </Card>

      <PlanImpactStats impact={plan.impact} />

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="actions-title">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="actions-title" className="text-title">
              Your day, step by step
            </h2>
            <p className="text-label text-muted" aria-live="polite">
              {doneCount} of {plan.items.length} done
            </p>
          </div>
          <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-subtle" aria-hidden="true">
            <div
              className="h-full rounded-full bg-good transition-[width] duration-500 ease-standard"
              style={{ width: `${(doneCount / Math.max(1, plan.items.length)) * 100}%` }}
            />
          </div>

          <SlotTimeline groups={groups} done={done} onToggle={toggle} />
        </section>

        <div className="space-y-6">
          <MemberBars plan={plan} names={names} />
          <Card className="animate-in">
            <h2 className="flex items-center gap-2 text-title">
              <HeartPulse className="h-5 w-5 text-bad" aria-hidden="true" />
              Health watch
            </h2>
            <p className="mt-2 text-label">{spellOutUnits(plan.healthNote)}</p>
            <p className="mt-3 text-caption text-muted">General guidance, not medical advice.</p>
          </Card>
          <CommunityCard plan={plan} />
          <Glossary />
        </div>
      </div>
    </div>
  );
}
