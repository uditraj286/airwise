import { Card } from "@/components/ui/Card";
import { Unit } from "@/components/ui/Unit";
import type { DailyPlan } from "@/lib/ai/plan";

/** "35% less with the plan", or "No estimated change". */
function cutLabel(cut: number): string {
  if (cut === 0) return "No estimated change";
  const direction = cut > 0 ? "less" : "more";
  return `${Math.abs(cut)}% ${direction} with the plan`;
}

/** Per-person particles breathed in, with and without the plan. */
export function MemberBars({ plan, names }: { plan: DailyPlan; names: Record<string, string> }) {
  const entries = Object.entries(plan.impact.byMember);
  const max = Math.max(...entries.map(([, v]) => v.baselineUg), 1);
  const fmt = new Intl.NumberFormat("en-IN");
  return (
    <Card className="animate-in">
      <h2 className="text-title">Estimated fine particles each person breathes in</h2>
      <p className="mt-1 text-label text-muted">
        A daily estimate based on local air and your household routine.
      </p>
      <ul className="mt-3 flex gap-4 text-caption text-muted" aria-hidden="true">
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-muted/40" /> Without the plan
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-brand" /> With the plan
        </li>
      </ul>
      <ul className="mt-4 space-y-4">
        {entries.map(([id, v]) => {
          const cut = v.baselineUg > 0 ? Math.round((1 - v.planUg / v.baselineUg) * 100) : 0;
          return (
            <li key={id}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate font-medium">{names[id] ?? id}</span>
                <span className="shrink-0 font-medium tabular-nums">{cutLabel(cut)}</span>
              </div>
              <div className="relative mt-1.5 h-2.5 rounded-full bg-subtle" aria-hidden="true">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-muted/40"
                  style={{ width: `${(v.baselineUg / max) * 100}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-brand transition-[width] duration-700 ease-standard"
                  style={{ width: `${(v.planUg / max) * 100}%` }}
                />
              </div>
              <p className="mt-1 text-caption text-muted">
                With the plan {fmt.format(v.planUg)} <Unit kind="dose" /> · Without it{" "}
                {fmt.format(v.baselineUg)} <Unit kind="dose" />
              </p>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
