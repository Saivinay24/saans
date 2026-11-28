# Architecture decision records

Each record states the decision, why it was made, and what it costs. Newest
last.

## ADR-001: Rules compute every fact; the model only explains

- **Decision:** a deterministic rules engine (`src/lib/domain/rules/`) produces
  every recommendation and every number. Gemini rewrites those facts in plain,
  local language and nothing else.
- **Why:** families act on these numbers. A model that invents a PM2.5 value or
  a percentage saved is a safety problem, not a style problem.
- **Cost:** the model cannot suggest advice the rules do not know. New advice
  means a new rule file.

## ADR-002: Every AI line passes a verifier or is replaced

- **Decision:** `src/lib/domain/verify.ts` checks each AI line: every number
  must match its own fact (Indic digits understood), and the text must stay in
  the plan language's script. Failing lines fall back to the verified rule text;
  the trust line says so.
- **Why:** a checker for every generator. Prompts alone cannot guarantee
  grounding.
- **Cost:** a correct but reworded number (for example a rounded value) is
  rejected. Measured live: 133 of 136 lines pass.

## ADR-003: Gemini Flash-Lite, one call per plan, structured output

- **Decision:** one `generateContent` call per plan with `responseJsonSchema`
  constrained to the real fact ids, cached by prompt hash.
- **Why:** measured 2.2 s on Flash-Lite against 5.7 s on Flash for the same
  prompt with identical grounding.
- **Cost:** less fluent prose than larger models; the verifier keeps it correct.

## ADR-004: The domain core is pure

- **Decision:** `src/lib/domain/` has no I/O. Services fetch; the domain
  computes. `tests/conventions/layers.test.ts` fails the build if the domain
  imports services, HTTP or config.
- **Why:** pure functions are fast to test exhaustively (the rule engine split
  was checked on 1,134 generated contexts) and impossible to break with a
  network change.

## ADR-005: Strict CSP with no inline anything

- **Decision:** per-request nonce with `'strict-dynamic'` for scripts, and
  `style-src 'self'` for styles. Band colours come from `data-level` tokens in
  CSS; the chart readout is positioned through CSSOM; zod runs `jitless` so
  nothing needs eval.
- **Why:** removes the whole class of injected script and style attacks, with
  zero console violations.
- **Cost:** dynamic styling must go through CSS custom properties set by script,
  never a `style` attribute.

## ADR-006: Size and shape limits are errors, not advice

- **Decision:** ESLint fails on files over 110 lines, functions over 30,
  complexity over 8, depth over 3, more than 3 parameters, any `as` cast or `!`
  assertion, in source and tests alike, with inline disables switched off. A
  test holds modules under 3.5 KB and stylesheets under 4 KB. (First set at 150,
  40 and 10; tightened once the code fit.)
- **Why:** small units are readable, reviewable and testable; casts hide the
  exact bugs strict TypeScript exists to catch.
- **Cost:** more files. Feature folders (`components/forecast`, `profile`,
  `plan`, `app`) keep them findable.

## ADR-007: No chart library, no UI kit

- **Decision:** the forecast is hand-written SVG over pure geometry functions
  (`src/components/forecast/geometry.ts`); controls are native elements.
- **Why:** smaller bundle, full control of accessibility (summary label plus
  data table), and every curve point unit tested.

## ADR-008: Refactors must be pixel-identical

- **Decision:** structural changes are gated by 63 deterministic screenshots
  across 6 viewports and every app state, with API fixtures; any changed pixel
  blocks the commit.
- **Why:** code quality work must never cost the user experience that was
  already approved.
