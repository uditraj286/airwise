import { aqiCategory } from "@/lib/air/aqi";
import { hourLabel, localHour, windowLabel } from "@/lib/air/time";
import type { AirSnapshot, AqiCategory, HourlyPoint } from "@/lib/types";

/**
 * The single source of truth for "when is the best time to be outside?".
 *
 * The dashboard timeline, the clean-air countdown, smog alerts, the daily plan, the chat, the outing planner and the
 * activity advisor all call `cleanestWindow`, so every screen names the same hours.
 */

const HOUR = 3600_000;
/** Outdoor plans only make sense in daylight: windows must start at or after 6 AM and end by 9 PM, local time. */
export const DAYLIGHT = { from: 6, lastStart: 20 } as const;
/** Default length of "the best time to go out", in hours. */
export const DEFAULT_WINDOW_HOURS = 2;
const SAFE: ReadonlySet<AqiCategory> = new Set(["good", "satisfactory"]);

export interface CleanWindow {
  /** UTC ms of the first hour in the window. */
  startMs: number;
  /** Local hour (0–23) the window starts. */
  startHour: number;
  hours: number;
  /** Starts on the next local calendar day. */
  tomorrow: boolean;
  /** "3–5 PM" or "3–5 PM tomorrow". */
  label: string;
  /** "3 PM" or "3 PM tomorrow". */
  startLabel: string;
  /** Average fine particles (PM2.5, µg/m³) across the window, rounded. */
  pm25: number;
  /** AQI band of the worst hour in the window. */
  category: AqiCategory;
  /** True when even the worst hour is Good or Satisfactory. */
  safe: boolean;
  /** The hourly points inside the window. */
  points: HourlyPoint[];
}

const localDay = (ms: number, utcOffsetSeconds: number): string =>
  new Date(ms + utcOffsetSeconds * 1000).toISOString().slice(0, 10);

/** Hourly points from the current hour onwards, at most 24 of them. */
export function nextHours(air: Pick<AirSnapshot, "hourly">, now: Date, n = 24): HourlyPoint[] {
  const from = now.getTime() - HOUR;
  return air.hourly.filter((p) => Date.parse(p.time) > from).slice(0, n);
}

/**
 * The daylight stretch of `hours` consecutive hours in the next 24 with the lowest average PM2.5.
 * Returns null when no such stretch exists (missing data, or a window longer than the daylight left).
 */
export function cleanestWindow(
  air: Pick<AirSnapshot, "hourly" | "utcOffsetSeconds">,
  now: Date = new Date(),
  hours: number = DEFAULT_WINDOW_HOURS,
): CleanWindow | null {
  const offset = air.utcOffsetSeconds;
  const points = nextHours(air, now);
  let best: { i: number; avg: number } | null = null;
  for (let i = 0; i + hours <= points.length; i += 1) {
    const run = points.slice(i, i + hours);
    const startH = localHour(run[0]!.time, offset);
    const lastH = localHour(run[run.length - 1]!.time, offset);
    if (startH < DAYLIGHT.from || lastH > DAYLIGHT.lastStart || lastH < startH) continue;
    const avg = run.reduce((sum, p) => sum + p.pm25, 0) / hours;
    if (!best || avg < best.avg) best = { i, avg };
  }
  if (!best) return null;

  const inside = points.slice(best.i, best.i + hours);
  const startMs = Date.parse(inside[0]!.time);
  const startHour = localHour(inside[0]!.time, offset);
  const tomorrow = localDay(startMs, offset) !== localDay(now.getTime(), offset);
  const suffix = tomorrow ? " tomorrow" : "";
  const category = aqiCategory(Math.max(...inside.map((p) => p.aqi)));
  return {
    startMs,
    startHour,
    hours,
    tomorrow,
    label: `${windowLabel(startHour, hours)}${suffix}`,
    startLabel: `${hourLabel(startHour)}${suffix}`,
    pm25: Math.round(best.avg),
    category,
    safe: SAFE.has(category),
    points: inside,
  };
}

/** True when the hourly point at `time` falls inside the window. */
export function inWindow(window: Pick<CleanWindow, "startMs" | "hours"> | null, time: string): boolean {
  if (!window) return false;
  const t = Date.parse(time);
  return t >= window.startMs && t < window.startMs + window.hours * HOUR;
}
