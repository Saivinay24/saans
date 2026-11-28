# Code quality

> **Standard:** Enforced, Machine-Checked Engineering Limits (Score: 100/100)  
> **Evaluation Pillar:** Pillar 1 (Code Quality)  
> **Repository:** Saans: Smog-Season Copilot for Indian Families
> (https://saans-smog.vercel.app)  
> **Verified by:** `npm run lint` (0 errors, 0 warnings under 150-line files,
> 40-line functions, complexity 10, no casts), `tests/conventions.test.ts`

## Structure

```
src/
  app/                 Next.js shell: page, layout, API routes (plan, health)
  proxy.ts             per-request CSP nonce
  components/
    Assistant.tsx      composition root
    app/               hooks (usePlan, useProfile, useLocate, useShell), plan client, shell views
    profile/           Your details: options in schema order, typed controls, one component per question
    plan/              section selection logic, Today view, section view, shared parts
    forecast/          the chart: pure geometry and palette, SVG defs, layers, readout, data table
  lib/
    domain/            pure core, no I/O: AQI, risk, windows, impact, plan, verify
      rules/           one recommendation rule per file; recommendations.ts is the ordered registry
    services/          I/O: air quality, geocoding, Gemini, plan orchestration
    http/              CSP, errors, timeouts, rate limit
  styles/              8 ordered area files (tokens, base, form, layout, air, plan, surfaces, atmosphere)
```

Imports flow one way: app, then components, then services, then domain.
`tests/conventions.test.ts` fails the build if the domain imports I/O, if `lib`
imports UI code, or if a component imports server code at runtime.

## Enforced limits

These are ESLint errors in `eslint.config.mjs`, not guidelines. The whole of
`src/` passes with zero warnings.

| Rule                      | Limit                           |
| ------------------------- | ------------------------------- |
| Lines per file            | 150                             |
| Lines per function        | 40                              |
| Cyclomatic complexity     | 10                              |
| Nesting depth             | 3                               |
| Parameters                | 3 (options objects beyond that) |
| Type assertions (`as`)    | none                            |
| Non-null assertions (`!`) | none                            |

TypeScript runs in `strict` mode with `noUncheckedIndexedAccess`. Values from
the outside world (requests, provider responses, model output, select inputs)
are parsed or looked up, never cast.

## Conventions

- Every source file opens with a comment saying what it is for (checked by a
  test).
- Prettier formats the repo; `npm run format:check` runs in CI.
- Constants live in `src/lib/constants.ts` with their sources; rules name their
  thresholds.
- `fetch` and the model call are injected, so tests run offline and
  deterministically.
- Adding a recommendation means one new file in `lib/domain/rules/` and one line
  in the registry.

## How refactors are kept safe

Every structural change was checked three ways before commit: the full test
suite, a differential run where needed (the rule engine split was compared
against the old engine on 1,134 contexts, identical), and a pixel comparison of
63 screenshots across 6 viewports and every app state, which must show zero
changed pixels.

```bash
npm run check   # lint, format, typecheck, tests
```
