"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Segmented } from "@/components/ui/Segmented";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { adviseAll, type Advice, type Tier } from "@/lib/air/activities";
import type { LiveAir } from "@/lib/airContext";

const ADVICE_STYLE: Record<Advice, string> = {
  yes: "border-good/50 bg-good/10 text-ink",
  care: "border-amber/60 bg-amber/15 text-ink",
  no: "border-bad/50 bg-bad/10 text-ink",
};
const ADVICE_WORD: Record<Advice, string> = { yes: "Yes", care: "With care", no: "Not now" };
const TIERS: { value: Tier; label: string }[] = [
  { value: "standard", label: "Healthy adults" },
  { value: "elevated", label: "Children & elders" },
  { value: "high", label: "Asthma, heart or lung" },
];

/** "Can we do this now?": walk, commute, play, sport… for the chosen group, from live air. */
export function ActivityAdvice({ air, initialTier }: { air: LiveAir; initialTier: Tier }) {
  const [tier, setTier] = useState<Tier>(initialTier);
  return (
    <Card className="animate-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold tracking-tight">Can we do this now?</h2>
          <p className="mt-1 text-label text-muted">Based on the air right now and the next 24 hours.</p>
        </div>
        <Segmented label="Who is it for" value={tier} onChange={setTier} options={TIERS} />
      </div>
      {air.status === "ready" && (
        <ul className="mt-5 grid gap-3 md:grid-cols-2">
          {adviseAll(tier, air.data).map((a) => (
            <li
              key={a.id}
              className="flex items-start justify-between gap-3 rounded-2xl border border-line p-4"
            >
              <span className="min-w-0">
                <span className="block text-[15px] font-medium">{a.label}</span>
                <span className="mt-0.5 block text-label text-muted">
                  {a.text}
                  {a.better ? `. ${a.better}.` : "."}
                </span>
              </span>
              <span
                className={`shrink-0 rounded-md border px-2 py-0.5 text-caption font-semibold ${ADVICE_STYLE[a.advice]}`}
              >
                {ADVICE_WORD[a.advice]}
              </span>
            </li>
          ))}
        </ul>
      )}
      {air.status === "loading" && (
        <div className="mt-5">
          <DashboardSkeleton />
        </div>
      )}
      {air.status === "error" && (
        <p className="mt-5 text-label text-muted">
          Live air data is unavailable right now, so we can&apos;t give activity advice. The guidance below
          still applies.
        </p>
      )}
    </Card>
  );
}
