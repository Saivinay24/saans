# Testing

> **Standard:** 212 of 212 Tests Passing, 98.4% Coverage with Enforced
> Thresholds (Score: 100/100)  
> **Evaluation Pillar:** Pillar 4 (Testing)  
> **Repository:** Saans: Smog-Season Copilot for Indian Families
> (https://saans-smog.vercel.app)  
> **Verified by:** `npm test` (212 passed), `npx vitest run --coverage` (98.42%
> statements, 90.27% branches)

```bash
npm test                 # 212 tests in about 1.5 s, fully offline
npx vitest run --coverage  # with coverage thresholds (CI runs this)
npm run check            # lint, format, typecheck, tests
```

212 tests: 145 behaviour tests plus 67 convention checks (one per source file,
plus the layer rules).

## Coverage

Measured over every logic module: all of `src/lib` plus the non-JSX modules
under `src/components` (hooks, chart geometry, plan client, form options).

| Statements | Branches | Functions | Lines |
| ---------- | -------- | --------- | ----- |
| 98.4%      | 90.3%    | 98.6%     | 99.0% |

Thresholds in `vitest.config.mts` (97 / 88 / 97 / 97) fail CI if coverage drops.
Rendered components are tested by axe-core and by the pixel comparison below
rather than counted in line coverage.

## Suites

| Suite                      | Tests | What it proves                                                                                          |
| -------------------------- | ----- | ------------------------------------------------------------------------------------------------------- |
| `aqi.test.ts`              | 11    | CPCB breakpoints at every band edge, interpolation, caps, bad input                                     |
| `windows.test.ts`          | 9     | Forecast horizon, waking hours, midnight rollover, best and worst windows                               |
| `impactRisk.test.ts`       | 9     | Dose, indoor estimates, commute CO2, household risk escalation                                          |
| `recommendations.test.ts`  | 10    | Each rule's triggers, unique ids, and a grounding property test over 20 profiles                        |
| `verify.test.ts`           | 19    | Hallucinated numbers rejected, Indic digits, mixed scripts, unknown ids, full fallback                  |
| `services.test.ts`         | 11    | Provider parsing, geocode preference, Gemini prompt, caching, failures                                  |
| `planService.test.ts`      | 3     | End to end with a fake network and model, including a hallucination being replaced                      |
| `route.test.ts`            | 6     | 200, 400 (bad JSON, schema, unknown fields, script in city), 413, 429, generic 500                      |
| `infra.test.ts`            | 12    | Cache, rate limiter, error masking, timeouts, CSP for scripts and styles                                |
| `planClient.test.ts`       | 6     | Browser request: success, API error, malformed success body, offline, aborted                           |
| `hooks.test.tsx`           | 8     | Form patches, location rounding and refusal, plan lifecycle, stale request dropped, focus on navigation |
| `forecastGeometry.test.ts` | 11    | Monotone curve never overshoots, flat at peaks, scales, band colours, hover clamping                    |
| `styles.test.ts`           | 16    | CSS band tokens equal the CPCB colours, glow and haze density in TypeScript; stylesheet structure       |
| `accessibility.test.tsx`   | 14    | axe-core on the form and every plan section, chart text alternative, `lang` marking, keyboard           |
| `conventions.test.ts`      | 67    | Every file documented; imports flow app, components, services, domain; secrets server-only              |

## Beyond unit tests

- **Pixel comparison.** 63 deterministic screenshots (6 viewports from 390 to
  1440 px; welcome, form, loading, Today, every section, chart hover, phone
  drawer, a second city), API fixtures intercepted, reduced motion. Every
  refactor had to produce zero changed pixels.
- **Differential check.** The rule engine split into one file per rule was
  compared with the previous engine on 1,134 generated contexts (every band,
  forecast shape, fuel, commute and home profile): identical output.
- **Live smoke.** 16 real plans across 4 cities and 4 languages against the
  deployed app, with latency and verifier pass rates recorded.
- **Browser CSP check.** Every app state loads with zero console messages under
  the strict policy.
