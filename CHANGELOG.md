# Changelog

Notable changes to AirWise. Dates are in IST.

## 2026-11-29: code-quality pass

- **Static analysis:** SonarJS rules now run with ESLint on all app code and fail CI on any finding:
  - nested conditionals replaced by early returns and lookup tables;
  - four complex functions split into small, named steps (alert rules, chat streaming, the air service, the daily schedule);
  - regexes bounded so they run in linear time;
  - floating promises go through one `runInBackground` helper.
- **Repo hygiene:** added `LICENSE` (MIT), `.editorconfig` and this changelog.

## 2026-11-29: security, testing and accessibility

- **Security:** a per-request nonce Content-Security-Policy (`src/proxy.ts`); no `'unsafe-inline'` scripts, and API responses deny everything.
- **Testing:** coverage now includes components and API routes, with CI gates. New suites render every screen against the real route handlers.
- **Accessibility:** axe scans enforce WCAG 2.2 AA plus best practices. The chat is a polite live log.
- **Code:** one logger (`no-console` everywhere else); large components split.

## 2026-11-28: one best time everywhere

- **One best time:** every "best time to go out" now comes from `cleanestWindow` (ADR-0006).
- **Smaller components:** the setup wizard, location picker, dashboard and sign-in card were split into small components and hooks.
- **Fixes:**
  - the setup distance box can be cleared and retyped;
  - the post-sign-in redirect only allows same-site pages.

## 2026-11-20: exact places

- **Exact place names:** the nearest real settlement is named (Bihta, not Bikram), and same-named villages are ranked nearest first with their block.
- **Fewer wrong names:** a detected place can be renamed. Guests always set up a fresh household.

## 2026-11-19: first release

- **First release:** live air with CPCB station blending, a Gemini-written daily plan with engine-computed impact, streaming plain-text chat, health and help, indoor hacks, accounts and sync.
