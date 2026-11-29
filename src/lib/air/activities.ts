import { aqiCategory } from "@/lib/air/aqi";
import { cleanestWindow } from "@/lib/air/bestTime";
import type { Member } from "@/lib/profile/schema";
import { memberRisk } from "@/lib/profile/schema";
import type { AirSnapshot, AqiCategory } from "@/lib/types";

/**
 * Plain "can we do this now?" advice per activity and person.
 *
 * Thresholds follow the CPCB National AQI health advisories (Satisfactory: minor discomfort for sensitive people;
 * Moderate: discomfort for people with lung or heart disease, children and older adults; Poor: discomfort for most
 * people on long exposure; Very Poor: illness on long exposure; Severe: affects healthy people). Hard exercise and
 * children's play raise breathing rate 2–3× (US EPA Exposure Factors Handbook 2011, Table 6-2), so those activities
 * get one step stricter limits.
 */
export type ActivityId = "walk" | "exercise" | "cycle" | "play" | "commute" | "windows" | "burning";
export type Tier = ReturnType<typeof memberRisk>;

/** The strictest group in the household, so advice protects the most vulnerable person by default. */
export function householdTier(members: readonly Member[]): Tier {
  const risks = members.map(memberRisk);
  if (risks.includes("high")) return "high";
  if (risks.includes("elevated")) return "elevated";
  return "standard";
}
export type Advice = "yes" | "care" | "no";

export interface ActivityVerdict {
  id: ActivityId;
  label: string;
  advice: Advice;
  /** Short sentence: "Fine now", "Keep it short and wear an N95 mask", "Not now". */
  text: string;
  /**
   * When it gets better, e.g. "Better at 2 PM tomorrow": the start of the day's cleanest window (the same time the
   * dashboard, plan and chat name). Null when it's fine now or when the cleanest window is now or no cleaner.
   */
  better: string | null;
}

const LEVEL: Record<AqiCategory, number> = {
  good: 0,
  satisfactory: 1,
  moderate: 2,
  poor: 3,
  very_poor: 4,
  severe: 5,
};

const ACTIVITIES: { id: ActivityId; label: string; vigorous: boolean }[] = [
  { id: "walk", label: "A walk outside", vigorous: false },
  { id: "commute", label: "School or office commute", vigorous: false },
  { id: "play", label: "Children's outdoor play", vigorous: true },
  { id: "exercise", label: "Running or sport", vigorous: true },
  { id: "cycle", label: "Cycling", vigorous: true },
  { id: "windows", label: "Opening the windows", vigorous: false },
  { id: "burning", label: "Burning leaves or waste", vigorous: false },
];

/** Highest AQI level (0–5) at which the activity is fine ("yes") and fine with care ("care"). */
function limits(id: ActivityId, tier: Tier, vigorous: boolean): { yes: number; care: number } {
  if (id === "windows") return { yes: 1, care: 3 };
  if (id === "burning") return { yes: -1, care: -1 };
  const base = TIER_LIMITS[tier];
  return vigorous ? { yes: base.yes - 1, care: base.care - 1 } : base;
}

/** Highest AQI level (0 = Good … 5 = Severe) that is "yes" and "with care" for each group. */
const TIER_LIMITS: Record<Tier, { yes: number; care: number }> = {
  standard: { yes: 2, care: 4 },
  elevated: { yes: 1, care: 3 },
  high: { yes: 1, care: 2 },
};

const WINDOW_TEXT: Record<Advice, string> = {
  yes: "Fine now, let fresh air in",
  care: "Only for 10 minutes, then shut them",
  no: "Keep them shut",
};

function adviceFor(level: number, lim: { yes: number; care: number }): Advice {
  if (level <= lim.yes) return "yes";
  if (level <= lim.care) return "care";
  return "no";
}

/** Play for children, exercise for active adults, otherwise a walk. */
function mainActivity(member: Member): ActivityId {
  if (member.ageGroup === "child") return "play";
  return member.outdoorActivity ? "exercise" : "walk";
}

function textFor(id: ActivityId, advice: Advice, vigorous: boolean): string {
  if (id === "burning")
    return "Never: it adds smoke for the whole street. Compost or hand it to waste collection";
  if (id === "windows") return WINDOW_TEXT[advice];
  if (advice === "yes") return "Fine now";
  if (advice === "care")
    return vigorous ? "Go easy, keep it short and wear an N95 mask" : "Keep it short and wear an N95 mask";
  return "Not now";
}

/** Advice for one activity at the current air, plus when it gets better (the day's cleanest window). */
export function adviseActivity(
  id: ActivityId,
  tier: Tier,
  air: AirSnapshot,
  now: Date = new Date(),
): ActivityVerdict {
  const def = ACTIVITIES.find((a) => a.id === id) ?? ACTIVITIES[0]!;
  const lim = limits(id, tier, def.vigorous);
  const level = LEVEL[aqiCategory(air.current.aqi)];
  const advice = adviceFor(level, lim);
  let better: string | null = null;
  if (advice !== "yes" && id !== "burning") {
    const window = cleanestWindow(air, now);
    if (window && window.startMs > now.getTime() && window.pm25 < air.current.pm25) {
      better = `Better at ${window.startLabel}`;
    }
  }
  return { id, label: def.label, advice, text: textFor(id, advice, def.vigorous), better };
}

/** Every activity for one risk tier. */
export function adviseAll(tier: Tier, air: AirSnapshot, now: Date = new Date()): ActivityVerdict[] {
  return ACTIVITIES.map((a) => adviseActivity(a.id, tier, air, now));
}

/** The one outdoor activity that matters most for this person: play for children, exercise if active, else a walk. */
export function memberAdvice(member: Member, air: AirSnapshot, now: Date = new Date()): ActivityVerdict {
  const id: ActivityId = mainActivity(member);
  return adviseActivity(id, memberRisk(member), air, now);
}

export const TIER_LABEL: Record<Tier, string> = {
  high: "Extra care",
  elevated: "Take care",
  standard: "Usual care",
};

export interface Outing {
  /** e.g. "2 PM" or "2 PM tomorrow". */
  start: string;
  /** e.g. "2–4 PM". */
  window: string;
  pm25: number;
  category: AqiCategory;
  /** True when this is still unhealthy (Poor or worse): wear a mask, keep it short. */
  unhealthy: boolean;
}

/** Best time for an outing of `hours` length in the next 24 hours (the shared `cleanestWindow`). */
export function bestOuting(air: AirSnapshot, hours: number, now: Date = new Date()): Outing | null {
  const window = cleanestWindow(air, now, hours);
  if (!window) return null;
  return {
    start: window.startLabel,
    window: window.label,
    pm25: window.pm25,
    category: window.category,
    unhealthy: LEVEL[window.category] >= LEVEL.poor,
  };
}
