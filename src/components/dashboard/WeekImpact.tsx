"use client";

import { CalendarDays, CheckCircle2, ClipboardList, Leaf, Sparkles } from "lucide-react";
import { ImpactCard } from "@/components/cards/ImpactCard";
import { useT } from "@/i18n/useT";
import type { DashboardModel } from "@/lib/dashboard";
import type { WeekSummary } from "@/lib/firebase/dayRecord";

/** This week's synced totals when signed in to the cloud; otherwise today's planned, done and smoke avoided. */
export function WeekImpact({ week, model }: { week: WeekSummary | null; model: DashboardModel }) {
  const t = useT();
  const stats = week
    ? [
        { icon: CheckCircle2, label: t("actions_done_week"), value: String(week.actionsDone) },
        { icon: CalendarDays, label: t("days_on_plan"), value: `${week.daysOnPlan}/7` },
        { icon: Leaf, label: t("co2_avoided"), value: String(week.co2KgAvoided), unit: "kilograms" },
      ]
    : [
        { icon: ClipboardList, label: t("planned"), value: String(model.plannedIds.length) },
        { icon: CheckCircle2, label: t("done"), value: String(model.doneIds.length) },
        {
          icon: Sparkles,
          label: t("exposure_cut"),
          value: `${Math.round(model.achieved.exposureReductionPct)}%`,
        },
      ];
  return (
    <ImpactCard
      title={week ? t("impact_week") : t("impact_title")}
      stats={stats}
      footnote={week ? t("synced_note") : undefined}
    />
  );
}
