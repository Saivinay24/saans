# Testing

> **Standard:** 171 of 171 Tests Passing, 100% Coverage with Thresholds at 100
> (Score: 100/100)  
> **Evaluation Pillar:** Pillar 4 (Testing)  
> **Repository:** Saans: Smog-Season Copilot for Indian Families
> (https://saans-smog.vercel.app)  
> **Verified by:** `npx vitest run --coverage` (171 passed in 36 files; 100%
> statements, branches, functions and lines)

```bash
npm test                   # 171 tests in about 1 s, fully offline
npx vitest run --coverage  # with coverage thresholds at 100 (CI runs this)
npm run check              # lint, format, typecheck, tests
```

## Coverage

Measured over every logic module: all of `src/lib` plus the non-JSX modules
under `src/components` (hooks, chart model and geometry, plan client, form
options).

| Statements | Branches | Functions | Lines |
| ---------- | -------- | --------- | ----- |
| 100%       | 100%     | 100%      | 100%  |

The thresholds in `vitest.config.mts` are 100 for all four, so a single untested
branch fails CI. Fallbacks that no input could reach were restructured away
rather than excluded: there are no coverage-ignore comments in the repository.
Rendered components are tested by axe-core and by the pixel comparison below.

## Suites

Each description is the test file's own opening comment.

| File                                  | Tests   | What it proves                                                                                                                                                                                                                                                                 |
| ------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `a11y/form.test.tsx`                  | 5       | The details form for assistive tech and keyboards: axe-clean, every control labelled, collapsible questions, a clear message instead of a silent failure, and chips that toggle with the space bar.                                                                            |
| `a11y/plan.test.tsx`                  | 4       | The plan for assistive tech: axe-clean in every section, a text alternative and data table for the chart, language tags on translated and English text, and Today's picks as buttons into their sections.                                                                      |
| `components/answers.test.ts`          | 2       | The closed question bars: each shows its answer in a few words, so the whole profile reads at a glance.                                                                                                                                                                        |
| `components/chartModel.test.ts`       | 4       | The chart model: what the screen reader hears, the hovered and cleanest hours, and the colours at the edges.                                                                                                                                                                   |
| `components/forecastGeometry.test.ts` | 11      | The forecast chart's numbers, tested without rendering: the curve, the scales, the band colours.                                                                                                                                                                               |
| `components/formState.test.ts`        | 1       | The form's mapping to an API request: device coordinates win over the city, and no commute means zero distance.                                                                                                                                                                |
| `components/planClient.test.ts`       | 6       | The browser's plan request: every outcome becomes something the UI can show, and nothing is trusted unchecked.                                                                                                                                                                 |
| `components/sections.test.ts`         | 1       | The headline shown as a title: a closing full stop or danda is dropped, other punctuation kept.                                                                                                                                                                                |
| `components/smogLayer.test.tsx`       | 3       | The smog backdrop: decorative and hidden from assistive tech, clear before a plan, thicker with each CPCB band, and the figure wears a mask from Poor up, matching the N95 advice.                                                                                             |
| `components/styles.test.ts`           | 19      | The stylesheet is part of the contract: band colours and haze density live in CSS (keyed on data-level) so the strict style CSP holds. These checks keep tokens.css equal to the TypeScript sources of truth, and keep the stylesheet split into small, documented area files. |
| `components/useAssistant.test.tsx`    | 1       | The app state in one hook: asking for a plan sends the view back to Today, closes the drawer and starts the request for the form as it stands.                                                                                                                                 |
| `components/usePlan.test.tsx`         | 3       | The plan request lifecycle: loading to done (keeping today's band for the backdrop), the API's message on failure, and a stale answer dropped when a newer request replaced it.                                                                                                |
| `components/useProfile.test.tsx`      | 4       | The profile hook: patches keep the rest of the form, a shared location is rounded to about 1 km, and a refused or missing location asks for the city instead.                                                                                                                  |
| `components/useShell.test.tsx`        | 1       | Navigation: opening a section moves focus to the content, and building again returns to Today with the drawer shut.                                                                                                                                                            |
| `conventions/files.test.ts`           | 6       | Holds every file to the conventions CODE_QUALITY.md states: an opening comment naming its one job, a doc comment on every export, and a size small enough to read in one sitting. Line and function limits are in eslint.config.mjs.                                           |
| `conventions/layers.test.ts`          | 4       | Imports only flow downward through the layers (app -> components -> lib/services -> lib/domain), so the domain core stays pure and testable and the Gemini key can never reach the browser.                                                                                    |
| `domain/aqi.test.ts`                  | 11      | CPCB National AQI: sub-index interpolation at band edges, the worse pollutant wins, and the category for each value.                                                                                                                                                           |
| `domain/grounding.test.ts`            | 1       | The rule text is its own fallback, so it must pass the same verifier as the AI: every number a fact's text uses is declared in that fact, for every profile at every band from Good to Severe.                                                                                 |
| `domain/impactRisk.test.ts`           | 9       | Impact maths and household risk: inhaled dose, indoor PM2.5 with a purifier, commute CO2, and who is most sensitive.                                                                                                                                                           |
| `domain/numbers.test.ts`              | 11      | Number grounding: digits inside names (PM2.5, N95, CO2) are not claims, Indic digits are read, and invented figures are caught.                                                                                                                                                |
| `domain/quietRules.test.ts`           | 2       | Rules that have nothing true to say stay silent: no forecast left means no timing advice, no one sensitive means no names.                                                                                                                                                     |
| `domain/rules.test.ts`                | 6       | The rules engine on air quality: the advisory leads, protection appears from Poor up, and activities move or get protected.                                                                                                                                                    |
| `domain/rulesProfile.test.ts`         | 3       | The rules engine on the family's profile: home sources, commute switches, and unique ids.                                                                                                                                                                                      |
| `domain/script.test.ts`               | 1       | Script policing: another Indian script inside the plan language is flagged; its own script, Latin and the shared danda are not.                                                                                                                                                |
| `domain/verify.test.ts`               | 4       | The verifier for whole narratives: grounded AI text is kept, invented numbers fall back to rule text, unknown ids are dropped.                                                                                                                                                 |
| `domain/verifyLines.test.ts`          | 4       | The verifier per line: translated titles and impacts are checked like explanations, and mixed-script lines are rejected.                                                                                                                                                       |
| `domain/windows.test.ts`              | 9       | Time windows: upcoming waking hours, the cleanest and dirtiest stretches, and midnight rollover.                                                                                                                                                                               |
| `http/infra.test.ts`                  | 8       | User-safe errors, fetch with timeouts, and the content security policy each response carries.                                                                                                                                                                                  |
| `http/limits.test.ts`                 | 4       | The TTL cache and the per-client rate limiter: entries expire, the oldest is evicted, and a client is held to its budget.                                                                                                                                                      |
| `http/route.test.ts`                  | 6       | POST /api/plan: 200 with an uncached plan, 400 for bad JSON or schema, 413 when too large, 429 when flooded, 500 hiding internals.                                                                                                                                             |
| `services/airQuality.test.ts`         | 3       | The air-quality provider: parses Open-Meteo, drops incomplete hours instead of guessing, and keys the cache to about 1 km.                                                                                                                                                     |
| `services/gemini.test.ts`             | 4       | The Gemini narrator: parsed output, a cache for identical prompts, null on any failure, and fact ids pinned to the plan.                                                                                                                                                       |
| `services/geminiClient.test.ts`       | 3       | The Gemini client with the SDK mocked: the request it sends (model, JSON schema, deadline, thinking budget), the reply it returns, and which generator the narrator picks from the environment.                                                                                |
| `services/geminiPrompt.test.ts`       | 2       | The Gemini prompt: computed facts and enums only, never free text from the user, and at-risk members only above Good.                                                                                                                                                          |
| `services/geocode.test.ts`            | 2       | Geocoding: the Indian match is preferred, and no match is a 404 the user can act on.                                                                                                                                                                                           |
| `services/planService.test.ts`        | 3       | The plan service end to end, with a fake network and model: verified AI text, hallucinations replaced, coordinates without geocoding.                                                                                                                                          |
| **Total**                             | **171** |                                                                                                                                                                                                                                                                                |

## Beyond unit tests

- **Pixel comparison.** 63 deterministic screenshots (6 viewports from 390 to
  1440 px; welcome, form, loading, Today, every section, chart hover, phone
  drawer, a second city), API fixtures intercepted, reduced motion. Every
  refactor had to produce zero changed pixels.
- **Test-title comparison.** Every restructure of the suite was checked by
  comparing the behaviour test titles before and after, so none could be dropped
  silently.
- **Differential check.** The rule engine split into one file per rule was
  compared with the previous engine on 1,134 generated contexts (every band,
  forecast shape, fuel, commute and home profile): identical output.
- **Live smoke.** 16 real plans across 4 cities and 4 languages against the
  deployed app, with latency and verifier pass rates recorded.
- **Browser CSP check.** Every app state loads with zero console messages under
  the strict policy.
