import { SLOT_ORDER, type Slot } from "@/lib/ai/fallback";
import type { PlanItem } from "@/lib/ai/plan";

/** Group plan items into the parts of the day, in a fixed order. Old cached plans without a slot go to "All day". */
export function groupBySlot(items: PlanItem[]): { slot: Slot; items: PlanItem[] }[] {
  return SLOT_ORDER.map((slot) => ({
    slot,
    items: items.filter((i) => (i.slot ?? "anytime") === slot),
  })).filter((g) => g.items.length > 0);
}

/** How many of the plan's steps are ticked off today. */
export const countDone = (items: readonly PlanItem[], done: readonly string[]): number =>
  done.filter((d) => items.some((i) => i.actionId === d)).length;
