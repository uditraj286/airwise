# ADR-0006: One "best time to go out" for every screen

**Status:** Accepted

## Context
Five features answered "when is the air cleanest?" with five different rules: the dashboard timeline (bottom fifth of daylight hours), the clean-air countdown (the first of those hours), the plan and chat (the single cleanest hour from the impact model), the outing planner (lowest average over a sliding window) and the activity advisor (the first hour under an AQI threshold). On the same day a family could read "3–5 PM", "12 PM tomorrow" and "2–4 PM tomorrow", which looks like the app contradicting itself.

## Decision
- `cleanestWindow(air, now, hours)` in `src/lib/air/bestTime.ts` is the only definition: the daylight stretch (starting 6 AM or later, ending by 9 PM local time) of `hours` consecutive hours in the next 24 with the lowest average PM2.5. The default is 2 hours.
- The dashboard timeline marks exactly those hours "best"; the countdown and smog alerts count to its start; the plan and chat context, the outing planner (with the length the family picks) and the activity advisor ("Better at …") all read from it.
- A unit test (`tests/unit/bestTime.test.ts`) asserts that every feature names the same window.

## Consequences
- One number per question across the app, which matches the "one number per moment" rule for the current reading.
- The impact model still ranks hours internally for exposure maths; it no longer supplies the time families see.
- Changing what "best" means is a one-function change, covered by tests.
