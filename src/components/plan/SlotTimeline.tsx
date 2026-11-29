import { CalendarRange, Moon, Sun, Sunrise, Sunset, Timer, type LucideIcon } from "lucide-react";
import { PlanItemCard } from "@/components/plan/PlanItemCard";
import type { Slot } from "@/lib/ai/fallback";
import type { PlanItem } from "@/lib/ai/plan";

const SLOT_META: Record<Slot, { title: string; hint: string; icon: LucideIcon }> = {
  morning: { title: "Morning", hint: "Before 12 PM", icon: Sunrise },
  afternoon: { title: "Afternoon", hint: "12–5 PM", icon: Sun },
  evening: { title: "Evening", hint: "5–9 PM", icon: Sunset },
  night: { title: "Tonight", hint: "9 PM → morning", icon: Moon },
  anytime: { title: "All day", hint: "Whenever it applies", icon: Timer },
  this_week: { title: "This week", hint: "Bigger swaps", icon: CalendarRange },
};

/** Plan steps grouped Morning → Tonight → All day → This week, on a vertical timeline. */
export function SlotTimeline({
  groups,
  done,
  onToggle,
}: {
  groups: { slot: Slot; items: PlanItem[] }[];
  done: readonly string[];
  onToggle: (actionId: string) => void;
}) {
  return (
    <ol className="relative space-y-7 before:absolute before:bottom-2 before:left-[17px] before:top-2 before:w-px before:bg-line">
      {groups.map(({ slot, items }) => {
        const meta = SLOT_META[slot];
        const Icon = meta.icon;
        return (
          <li key={slot} className="relative">
            <div className="mb-3 flex items-center gap-3">
              <span className="relative z-[1] grid h-9 w-9 place-items-center rounded-xl border border-brand/20 bg-surface text-brand">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <h3 className="text-label font-medium">
                {meta.title} <span className="font-normal text-muted">· {meta.hint}</span>
              </h3>
            </div>
            <ol className="space-y-3 pl-12">
              {items.map((item) => (
                <PlanItemCard
                  key={item.actionId}
                  item={item}
                  done={done.includes(item.actionId)}
                  onToggle={() => onToggle(item.actionId)}
                />
              ))}
            </ol>
          </li>
        );
      })}
    </ol>
  );
}
