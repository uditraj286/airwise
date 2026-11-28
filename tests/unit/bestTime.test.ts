import { adviseActivity, bestOuting } from "@/lib/air/activities";
import { cleanestWindow, DAYLIGHT, inWindow, nextHours } from "@/lib/air/bestTime";
import { cleanAirCountdown } from "@/lib/air/countdown";
import { dayOutlook } from "@/lib/air/dayWindows";
import { buildContext } from "@/lib/ai/context";
import { DEMO_PROFILE } from "@/lib/profile/schema";
import type { AirSnapshot, HourlyPoint } from "@/lib/types";
import { air, NOW } from "../fixtures";

describe("cleanest window", () => {
  const snap = air();

  it("picks the daylight stretch with the lowest average fine particles", () => {
    const w = cleanestWindow(snap, NOW, 2)!;
    expect(w.hours).toBe(2);
    expect(w.points).toHaveLength(2);
    expect(w.startHour).toBeGreaterThanOrEqual(DAYLIGHT.from);
    expect(w.startHour + 1).toBeLessThanOrEqual(DAYLIGHT.lastStart);
    // No other daylight pair in the next 24 hours is cleaner.
    const points = nextHours(snap, NOW);
    for (let i = 0; i + 1 < points.length; i += 1) {
      const window = cleanestWindow({ ...snap, hourly: points.slice(i, i + 2) }, NOW, 2);
      if (window) expect(window.pm25).toBeGreaterThanOrEqual(w.pm25);
    }
    expect(w.label).toMatch(/^\d{1,2}( AM| PM)?–\d{1,2} (AM|PM)( tomorrow)?$/); // "3–5 PM", "11 AM–1 PM"
    expect(w.startLabel).toMatch(/^\d{1,2} (AM|PM)( tomorrow)?$/);
  });

  it("returns null without data or when the stretch can't fit in daylight", () => {
    expect(cleanestWindow({ ...snap, hourly: [] }, NOW)).toBeNull();
    expect(cleanestWindow(snap, NOW, 20)).toBeNull();
    expect(inWindow(null, snap.hourly[0]!.time)).toBe(false);
  });

  it("calls a window safe only when every hour is Good or Satisfactory", () => {
    const clean: AirSnapshot = {
      ...snap,
      hourly: snap.hourly.map((p): HourlyPoint => ({ ...p, pm25: p.pm25 / 10, aqi: Math.round(p.aqi / 8) })),
    };
    expect(cleanestWindow(clean, NOW)!.safe).toBe(true);
    expect(cleanestWindow(snap, NOW)!.safe).toBe(false);
  });
});

describe("every feature names the same best time", () => {
  const snap = air();
  const best = cleanestWindow(snap, NOW)!;

  it("dashboard, countdown, plan, chat, outing planner and activity advisor agree", () => {
    const outlook = dayOutlook(snap, NOW);
    expect(outlook.goOut?.label).toBe(best.label);
    expect(outlook.slots.filter((s) => s.verdict === "best").map((s) => s.time)).toEqual(
      best.points.map((p) => p.time),
    );

    const countdown = cleanAirCountdown(outlook, NOW.getTime());
    expect(countdown.label).toBe(`Cleanest air starts at ${best.startLabel}`);
    expect(countdown.targetMs).toBe(best.startMs);

    const ctx = buildContext(DEMO_PROFILE, snap, NOW);
    expect(ctx.bestWindow).toBe(best.label);
    expect(ctx.bestHour).toBe(best.startHour);

    expect(bestOuting(snap, 2, NOW)?.window).toBe(best.label);

    const walk = adviseActivity("walk", "high", snap, NOW);
    expect(walk.advice).not.toBe("yes");
    expect(walk.better).toBe(`Better at ${best.startLabel}`);
  });

  it("gives no 'better at' time while the cleanest window is already running", () => {
    const during = new Date(best.startMs + 10 * 60_000);
    expect(adviseActivity("walk", "high", snap, during).better).toBeNull();
  });
});
