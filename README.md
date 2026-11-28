# Saans

**A smog-season copilot for Indian families.** Saans reads live air quality for your city, finds today's cleanest hours for your family's actual routine, fixes the air inside your home, and suggests lower-emission swaps. Every recommendation shows its direct impact as a number, and the plan is written by Gemini in your language.

_Saans_ means "breath" in Hindi.

**Live:** https://saans-smog.vercel.app
**Challenge:** PromptWars Virtual, Challenge 6: Urban Air Quality Assistant

---

## Chosen vertical

**Urban Indian households with a vulnerable member during winter smog**: children, people over 60, someone with asthma or a heart condition, a pregnancy, or someone who works outdoors.

Every November, cities across North and East India sit in CPCB's "Very Poor" and "Severe" bands for weeks. Families get a single AQI number and generic advice ("avoid going out"). What they actually need to decide is concrete: _when_ to walk, whether to send the kids to play, which room to keep clean, whether the coil by the bed matters, and whether changing the commute helps. Saans answers those questions for their household, today, in their language.

## What it does

| The brief asks for                 | Saans does                                                                                                                                                                        |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A GenAI-powered assistant          | Gemini 3.5 Flash-Lite writes the personalised plan in English, Hindi, Bengali, Marathi, Telugu or Tamil                                                                           |
| Navigate severe winter smog        | Live PM2.5 and PM10 (Open-Meteo, Copernicus CAMS model) converted to India's National AQI with the CPCB health statement                                                          |
| Low-emission daily routines        | A 24-hour forecast search for the cleanest and dirtiest waking windows for each activity the family does (walk, run, school drop-off, outdoor play, outdoor work)                 |
| Indoor air quality hacks           | Rules on the home profile: one clean room with a purifier (or a DIY filter fan), ventilation timed to the cleanest hour, mosquito coils and incense, indoor smoking, cooking fuel |
| Sustainable alternatives           | The lowest-carbon realistic commute switch (walk/cycle for short trips, metro or bus otherwise), LPG or induction instead of solid fuel, reporting open burning                   |
| Tailored to location and lifestyle | Geocoded city or browser location (rounded to ~1 km), plus household, activities, commute and home                                                                                |
| Clearly explain the direct impact  | Each action carries a computed figure: "62% less PM2.5 inhaled than at the worst time", "10.4 kg CO2 saved a week, about 538 kg a year"                                           |

**What you see.** The background haze takes the CPCB band colour of today's air and thickens with it, green and thin on a Good day, dense red-brown on a Severe one. A small flat character in the corner breathes deeply with closed eyes when the air is clean and wears an N95 from Poor upward. The forecast is a night-sky chart whose line and glow follow the CPCB bands hour by hour; hover any hour for its PM2.5 and band. Next to the plan headline a glance strip shows the cleanest hour, the worst hour and the household risk. All decoration is `aria-hidden`, text sits on solid cards, and `prefers-reduced-motion` stops the motion.

## How the solution works

```
 browser form ──POST /api/plan──▶ validate (zod, strict, 4 KB cap, rate limit)
                                       │
                         geocode city (cached 24 h)
                                       │
                     air quality + 48 h forecast (cached 10 min)
                                       │
              ┌────────────── deterministic engine (pure, tested) ──────────────┐
              │ CPCB AQI ─ household risk ─ cleanest windows ─ 10 rules ─ impact │
              └──────────────────────────────┬───────────────────────────────────┘
                                              │ facts[]: id, text, impact, allowed numbers
                                              ▼
                         Gemini 3.5 Flash-Lite, structured JSON output
                                              │ narrative per fact id
                                              ▼
                     VERIFIER: every number in the AI text must exist in that fact
                                              │
                      grounded line ─▶ shown │ ungrounded line ─▶ rule text shown instead
                                              ▼
                                  accessible plan in the UI
```

### Approach and logic

1. **Air quality index.** PM2.5 and PM10 sub-indices are interpolated on the CPCB National AQI breakpoints; the higher one wins (CPCB method). `src/lib/domain/aqi.ts`
2. **Household risk.** Base risk follows the AQI band; any sensitive member raises it one step, except on a Good day (CPCB: minimal impact for everyone). `src/lib/domain/risk.ts`
3. **Cleanest windows.** A sliding-window search over the next 24 hours (O(n)) finds the lowest and highest mean PM2.5 windows inside waking hours (6 AM to 10 PM), sized to each activity. `src/lib/domain/windows.ts`
4. **Rules.** Ten small, independent rules turn context into facts. A rule is one pure function plus one line in the registry, so adding or removing one touches nothing else. `src/lib/domain/recommendations.ts`
   - Movable activities are scheduled into the cleanest window; the saving is the inhaled-dose difference (concentration x breathing rate x time).
   - Fixed activities (school run, outdoor work) get N95 protection instead of an impossible reschedule, and only when the forecast actually reaches the Poor band.
   - On Severe days, vigorous exercise moves indoors.
   - Indoor rules fire only when they apply (no purifier advice on a Good day, no cooking advice for induction homes).
5. **Impact maths.** Every constant (breakpoints, breathing rates, indoor/outdoor ratios, emission factors) lives in one file with its source. `src/lib/constants.ts`

### Why Gemini sits behind a checker

An assistant that tells a parent "62% less exposure" has to be right. So the model never computes anything: the engine does, and Gemini only explains. The verifier (`src/lib/domain/verify.ts`) extracts every number from each AI sentence (including Devanagari and Bengali digits, and ignoring names like PM2.5 and N95 in whichever script the model writes them) and checks it against the numbers that fact declares. A line with an invented figure, or written partly in another script (Hindi words inside a Telugu plan, say), is replaced by the verified rule text, and the UI says which happened. A test proves every rule's own text passes the same check across many air and household profiles.

If Gemini is slow, down, or returns bad JSON, the user still gets the full verified plan.

## Google services used

| Service                                                   | Where                        | Why                                                                                                  |
| --------------------------------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------- |
| **Gemini API** (`gemini-3.5-flash-lite`, `@google/genai`) | `src/lib/services/gemini.ts` | Writes the headline, overview and one explanation per fact in the family's language                  |
| Gemini **structured output** (`responseJsonSchema`)       | same                         | Guarantees parseable JSON; fact ids are an enum, so the model cannot cite a fact that does not exist |
| Gemini **system instructions**                            | same                         | Fixes tone, plain language, no medical advice, numbers only from facts                               |

The engine does the reasoning, so a fast non-thinking model is enough. Measured on the real 11-fact Hindi prompt (2026-11-28): Flash-Lite 2.2 s, Flash 5.7 s, both fully grounded. The model is configurable (`GEMINI_MODEL`, optional `GEMINI_THINKING_BUDGET`), with an 8 s timeout after which the verified text is served.

## Code quality

- **Layered:** `domain/` is pure and framework-free; `services/` does I/O; `app/api/` is a thin HTTP shell; `components/` is presentation.
- **Strict TypeScript** (`strict`, `noUncheckedIndexedAccess`), zod schemas at every boundary, one error shape (`AppError`).
- **ESLint** (Next core-web-vitals + typescript-eslint, `no-explicit-any`, `eqeqeq`) passes with zero warnings; CI runs lint, typecheck, tests and build on every push.
- **No magic numbers:** constants with sources in one module; named thresholds in rules.
- **Dependency injection** for `fetch` and the model call, which keeps tests offline and deterministic.

## Security

- Gemini key is **server-only** (`server-only` import guard, never sent to the browser), loaded from environment, `.env*` gitignored.
- **Input validation:** strict zod schema (unknown fields rejected), city names limited to letters and punctuation, numeric ranges bounded.
- **No prompt injection path:** the model receives only computed facts and enum values; the city sent to Gemini is the geocoder's name, not user text.
- **Abuse limits:** per-IP rate limit (12 requests/minute, configurable) and a 4 KB body cap.
- **Nonce-based Content-Security-Policy:** a fresh 128-bit nonce per page request (`src/proxy.ts`); scripts run only with that nonce plus `'strict-dynamic'`, no `unsafe-inline` or `unsafe-eval` in production; API responses get `default-src 'none'`.
- **Headers:** HSTS, Cross-Origin-Opener-Policy, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` (geolocation self only), `X-Frame-Options: DENY`, `poweredByHeader` off.
- **Privacy:** nothing is stored; browser location is rounded to two decimals (~1 km) before leaving the device; logs contain no profile data; internal errors return a generic message.
- Upstream calls have hard timeouts; failures return user-safe errors.

## Efficiency

- **Caching:** air quality per ~1 km cell for 10 minutes (data updates hourly), geocoding for 24 hours, Gemini narratives by prompt hash for 10 minutes. LRU-bounded.
- **One model call** per plan on the fastest adequate model, compact JSON prompt, constrained output.
- **Measured live** (Vercel `bom1`, 16 plans across 4 cities and 4 languages, 2026-11-28): p50 **2.8 s**, p95 **4.3 s** for a full plan including Gemini (122 of 124 AI lines passed the verifier); a repeat request served from cache returns in about **0.12 s**. Raw runs are in the submission evidence.
- **O(n)** window search; the rules run in microseconds.
- The page shell is tiny and rendered per request only to carry the CSP nonce; all data work happens in `/api/plan`. Deployed in Mumbai (`bom1`) near the users and the data.
- Two runtime dependencies beyond Next/React: `zod` and `@google/genai`. No chart library: the forecast is a hand-written SVG.

## Accessibility

- Semantic structure: one `h1`, landmarks, `fieldset`/`legend` groups, every control labelled.
- **Atkinson Hyperlegible** for body text, a typeface designed for low-vision readers.
- Status announced via `aria-live`; focus moves to the plan when it is ready; skip link.
- The forecast chart has a summary `aria-label` and a full data table for screen readers.
- Full keyboard use with visible focus rings; 44 px touch targets; `prefers-reduced-motion` respected.
- Text contrast meets WCAG AA (ink #1b2a33 on #eef2f4 is 13:1; muted #4a5a64 is 6.3:1; primary button white on #2b6f7f is 5.7:1; impact green #1d6b45 on white is 6.5:1).
- Plans in six Indian languages for families who do not read English comfortably; titles, explanations and impact lines are all translated and verified, and each block carries the right `lang` attribute so screen readers switch voice (English fallback lines are marked `lang="en"`).

## Testing

```bash
npm test               # 103 tests, about 1 s
npm run test:coverage  # 97.8% statements, 91.8% branches on src/lib
npm run lint           # ESLint: next/core-web-vitals + typescript, zero warnings
npm run check          # lint + typecheck + tests (also run in GitHub Actions CI)
```

| Suite                     | Covers                                                                                                                                  |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `aqi.test.ts`             | CPCB breakpoints at every band edge, interpolation, caps, bad input                                                                     |
| `windows.test.ts`         | horizon slicing, waking-hour filter, midnight rollover, best/worst selection                                                            |
| `impactRisk.test.ts`      | dose maths, indoor estimates, commute CO2, risk escalation                                                                              |
| `recommendations.test.ts` | each rule's trigger conditions, unique ids, and a grounding property test over 20 profiles                                              |
| `verify.test.ts`          | hallucinated numbers rejected, Indic digits, PM2.5/N95/CO2 written in Devanagari, Bengali, Tamil and Telugu, unknown ids, full fallback |
| `services.test.ts`        | provider parsing (drops incomplete hours), geocode preference, Gemini prompt, caching, failure handling                                 |
| `planService.test.ts`     | end to end with fake network and model, including a hallucination being replaced                                                        |
| `route.test.ts`           | 200, 400 (bad JSON, schema, unknown fields, script in city), 413, 429, generic 500                                                      |
| `infra.test.ts`           | TTL/LRU cache, rate limiter, error masking, fetch timeouts, CSP nonce policy                                                            |
| `accessibility.test.tsx`  | axe-core on the form and the plan, chart text alternative, `lang` marking, keyboard toggling                                            |

## Run it locally

```bash
git clone https://github.com/Saivinay24/saans.git
cd saans
npm install
cp .env.example .env.local      # add your GEMINI_API_KEY (works without it, rules-only)
npm run dev                     # http://localhost:3000
```

Works the same on Windows, macOS and Linux (Node 22).

## Assumptions

- **Model data, not a station.** Open-Meteo serves the Copernicus CAMS forecast at ~11 km resolution. It tracks city-wide smog episodes well but can differ from the nearest CPCB monitor.
- **Hourly AQI is indicative.** CPCB defines the index on 24-hour averages; Saans applies the same breakpoints to the current hour so families can act on today's air. The UI says so.
- **Estimates are conservative:** indoor air at 70% of outdoor with windows shut, a HEPA purifier removing 50% more, N95 real-world reduction 80% (not the 95% label), public transport costed at the bus factor (higher than metro).
- **Breathing rates** are adult values (US EPA Exposure Factors Handbook); children's absolute intake is lower but per body weight higher, so the relative savings shown hold.
- Waking hours are 6 AM to 10 PM local time.
- Not medical advice: the assistant refers symptoms to a doctor.

## Project structure

```
src/
  app/            page, layout, API routes (plan, health), styles
  components/     Assistant (state), ProfileForm, PlanView, ForecastChart, icons
  lib/
    constants.ts  every threshold and factor, with sources
    schemas.ts    zod request and narrative schemas, Gemini JSON schema
    domain/       aqi, risk, windows, impact, recommendations, plan, verify (pure)
    services/     airQuality, geocode, gemini, planService (I/O)
    http/         errors, fetchJson (timeouts), rateLimit
tests/            vitest suites and fixtures
```

## Data sources

Open-Meteo Air Quality and Geocoding APIs (free, no key) · CPCB National Air Quality Index (2014) · US EPA Exposure Factors Handbook (2011) · ICCT India fleet emission averages · DMRC sustainability reporting · Liu et al., Environmental Health Perspectives (2003) on mosquito-coil emissions.

## License

MIT
