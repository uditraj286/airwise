import { StatCard } from "@/components/cards/StatCard";
import type { DailyPlan } from "@/lib/ai/plan";

/** The four headline numbers for today's plan. */
export function PlanImpactStats({ impact }: { impact: DailyPlan["impact"] }) {
  return (
    <section aria-label="Plan impact" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        hero
        title="Less smoke breathed"
        value={Math.round(impact.exposureReductionPct)}
        suffix="%"
        foot="Whole family, today"
      />
      <StatCard
        title="Cigarettes avoided"
        value={impact.cigarettesAvoidedPerDay}
        decimals={1}
        foot="Today, in smoke breathed"
      />
      <StatCard
        title="CO₂ saved"
        value={impact.co2KgWeek}
        decimals={1}
        unit="kilograms"
        foot="Each week, from your swaps"
      />
      <StatCard
        title="Smog not added"
        value={impact.pm25GWeek}
        decimals={2}
        unit="grams"
        foot="Fine smoke (PM2.5) each week"
      />
    </section>
  );
}
