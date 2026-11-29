import { aqiCategory } from "@/lib/air/aqi";
import { cleanestWindow, inWindow, nextHours, type CleanWindow } from "@/lib/air/bestTime";
import { hourLabel, localHour, windowLabel } from "@/lib/air/time";
import type { AirSnapshot, AqiCategory, HourlyPoint } from "@/lib/types";

/** What a family should do in a given hour. */
export type Verdict = "best" | "okay" | "avoid";

export interface HourSlot {
  time: string;
  hour: number;
  /** True when this hour falls on the next calendar day (local time). */
  tomorrow: boolean;
  pm25: number;
  aqi: number;
  category: AqiCategory;
  verdict: Verdict;
  isNow: boolean;
}

export interface Window {
  start: number;
  length: number;
  /** Starts on the next calendar day. */
  tomorrow: boolean;
  /** e.g. "3–5 PM" or "6–11 AM tomorrow". */
  label: string;
}

export interface DayOutlook {
  slots: HourSlot[];
  /** Cleanest daytime window to be outdoors (the shared `cleanestWindow`). */
  goOut: (Window & { pm25: number; category: AqiCategory; safe: boolean }) | null;
  /** Worst windows: keep windows shut, stay in. */
  stayIn: Window[];
  /** Human sentence, e.g. "Go out 3–5 PM. Stay in 7–11 PM." */
  summary: string;
}

const HOUR = 3600_000;

/**
 * Classify each hour:
 *   best  = the hours of the day's cleanest daylight window (`cleanestWindow`), so every screen agrees
 *   avoid = the dirtiest 30% of hours, unless the air is actually Good/Satisfactory. Verdicts are relative within
 *           the day: in cities where every hour is unhealthy, absolute thresholds would mark it all red.
 *   okay  = everything else
 */
export function classifyHours(
  points: HourlyPoint[],
  utcOffsetSeconds: number,
  now: Date,
  best: Pick<CleanWindow, "startMs" | "hours"> | null,
): HourSlot[] {
  if (points.length === 0) return [];
  const sorted = points.map((p) => p.pm25).sort((a, b) => a - b);
  const avoidFrom = sorted[Math.floor(sorted.length * 0.7)] ?? Infinity;
  const nowMs = now.getTime();
  const localDate = (ms: number): string => new Date(ms + utcOffsetSeconds * 1000).toISOString().slice(0, 10);
  const today = localDate(nowMs);

  return points.map((p) => {
    const category = aqiCategory(p.aqi);
    const clean = category === "good" || category === "satisfactory";
    let verdict: Verdict = "okay";
    if (inWindow(best, p.time)) verdict = "best";
    else if (p.pm25 >= avoidFrom && !clean) verdict = "avoid";
    const t = Date.parse(p.time);
    return {
      time: p.time,
      hour: localHour(p.time, utcOffsetSeconds),
      tomorrow: localDate(t) !== today,
      pm25: Math.round(p.pm25),
      aqi: p.aqi,
      category,
      verdict,
      isNow: nowMs >= t && nowMs < t + HOUR,
    };
  });
}

/** Merge consecutive slots with the given verdict into windows, in time order. */
export function mergeWindows(slots: HourSlot[], verdict: Verdict): Window[] {
  const out: Window[] = [];
  let run: { start: number; length: number; tomorrow: boolean } | null = null;
  const flush = (): void => {
    if (run)
      out.push({ ...run, label: `${windowLabel(run.start, run.length)}${run.tomorrow ? " tomorrow" : ""}` });
    run = null;
  };
  for (const s of slots) {
    if (s.verdict !== verdict) {
      flush();
      continue;
    }
    // a window that starts tonight and runs past midnight stays one window ("10 PM–2 AM")
    if (run) run.length += 1;
    else run = { start: s.hour, length: 1, tomorrow: s.tomorrow };
  }
  flush();
  return out;
}

/** Everything the dashboard needs to explain today's timing in plain words. */
export function dayOutlook(air: AirSnapshot, now: Date = new Date()): DayOutlook {
  const best = cleanestWindow(air, now);
  const slots = classifyHours(nextHours(air, now), air.utcOffsetSeconds, now, best);
  const goOut: DayOutlook["goOut"] = best
    ? {
        start: best.startHour,
        length: best.hours,
        tomorrow: best.tomorrow,
        label: best.label,
        pm25: best.pm25,
        category: best.category,
        safe: best.safe,
      }
    : null;
  const stayIn = mergeWindows(slots, "avoid");
  const parts: string[] = [];
  if (goOut) parts.push(`${goOut.safe ? "Go out" : "Least bad time outside"}: ${goOut.label}.`);
  if (stayIn.length) parts.push(`Stay in: ${stayIn.map((w) => w.label).join(", ")}.`);
  return { slots, goOut, stayIn, summary: parts.join(" ") };
}

export const VERDICT_TEXT: Record<Verdict, string> = {
  best: "Lower levels in daylight",
  okay: "Other forecast hours",
  avoid: "Stay in, windows shut",
};

/** "Now", or "3 PM". */
export const slotLabel = (s: Pick<HourSlot, "hour" | "isNow">): string =>
  s.isNow ? "Now" : hourLabel(s.hour);
