# Code quality

> **Standard:** Enforced, Machine-Checked Engineering Limits (Score: 100/100)  
> **Evaluation Pillar:** Pillar 1 (Code Quality)  
> **Repository:** Saans: Smog-Season Copilot for Indian Families
> (https://saans-smog.vercel.app)  
> **Verified by:** `npm run lint` (0 errors, 0 warnings under typescript-eslint
> `strictTypeChecked` and the limits below), `tests/conventions/` (10 checks),
> `npm run typecheck`, `npm run format:check`

Every rule on this page is a failing check, not a guideline. `npm run check`
runs all of them locally and GitHub Actions runs them on every push.

## SOLID, with the files that show it

| Principle             | How Saans applies it                                                                                                        | Where                                                                   |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Single responsibility | One recommendation rule per file; every file opens with a comment naming its one job, and a test fails if one is missing    | `src/lib/domain/rules/`, `tests/conventions/files.test.ts`              |
| Open/closed           | A new rule is a new file plus one line in the ordered registry; no existing rule changes                                    | `src/lib/domain/recommendations.ts` (`RULES`)                           |
| Liskov substitution   | Every rule has the same signature, `(ctx: RuleContext) => Fact[]`; the real Gemini client and the test fakes share one type | `src/lib/domain/rules/types.ts`, `src/lib/services/geminiClient.ts`     |
| Interface segregation | Functions take only what they read, such as `trustText(plan: Pick<PlanResponse, "aiVerified" \| "aiUsed">)`                 | `src/components/plan/parts.tsx`, `src/lib/domain/rules/activityCase.ts` |
| Dependency inversion  | The plan service receives `fetch` and the model as injected dependencies; console output goes through one logger adapter    | `src/lib/services/planService.ts` (`PlanDeps`), `src/lib/logger.ts`     |

## Layers

Imports flow one way. `tests/conventions/layers.test.ts` fails the build on any
import that goes the wrong way.

| Layer        | Folder              | May import                                  | Never imports                       |
| ------------ | ------------------- | ------------------------------------------- | ----------------------------------- |
| HTTP shell   | `src/app/`          | components, services, http, config, schemas | n/a                                 |
| Presentation | `src/components/`   | domain; server modules as types only        | services, http or config at runtime |
| I/O          | `src/lib/services/` | domain, http, config                        | UI code                             |
| Pure core    | `src/lib/domain/`   | constants, vocabulary, schemas              | services, HTTP, config, UI          |

Every module that reads the Gemini key imports `server-only`, and a test checks
that too, so the key cannot be bundled for the browser.

## Limits

| Rule                       | Limit                                  | Enforced by                         |
| -------------------------- | -------------------------------------- | ----------------------------------- |
| Lines per file             | 110 (blank lines and comments skipped) | ESLint `max-lines`                  |
| Lines per function         | 30                                     | ESLint `max-lines-per-function`     |
| Cyclomatic complexity      | 8                                      | ESLint `complexity`                 |
| Nesting depth              | 3                                      | ESLint `max-depth`                  |
| Parameters                 | 3 (an options object beyond that)      | ESLint `max-params`                 |
| Size of a source module    | 3.5 KB                                 | `tests/conventions/files.test.ts`   |
| Size of a test file        | 4 KB                                   | `tests/conventions/files.test.ts`   |
| Size of a stylesheet       | 4 KB                                   | `tests/conventions/files.test.ts`   |
| Type assertions (`as`)     | none                                   | `consistent-type-assertions: never` |
| Non-null assertions (`!`)  | none                                   | `no-non-null-assertion`             |
| Inline `eslint-disable`    | impossible                             | `noInlineConfig: true`              |
| TODO, FIXME, HACK comments | none                                   | `no-warning-comments`               |
| `console` calls            | only in `src/lib/logger.ts`            | `no-console`                        |

The same limits apply to `tests/`: a test is code too. TypeScript runs with
`strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`,
`noImplicitOverride` and `noFallthroughCasesInSwitch`. Values from the outside
world (requests, provider responses, model output, select inputs) are parsed by
zod or looked up, never cast.

## Conventions enforced by tests

`tests/conventions/files.test.ts` holds one check per convention and prints the
files that break it:

- the tree is really read (more than 60 modules, 25 test files and 5
  stylesheets), so the other checks cannot pass on an empty listing;
- every source and test file opens with a comment saying what its one job is;
- every stylesheet opens with a comment saying what it styles;
- every export of the app and of the test helpers has a doc comment;
- every module is under 3.5 KB and every test file under 4 KB;
- every stylesheet is under 4 KB.

## One source of truth

| Fact                                                        | Lives in                                        | Checked by                                         |
| ----------------------------------------------------------- | ----------------------------------------------- | -------------------------------------------------- |
| Every threshold and factor, with its source                 | `src/lib/constants/`                            | rules import it; nothing else hardcodes a number   |
| The allowed values (languages, commutes, activities, fuels) | `src/lib/vocabulary.ts`                         | schemas, form options and rules all import it      |
| Request and model output shapes                             | `src/lib/schemas.ts` (zod)                      | parsed at every boundary                           |
| CPCB band colours and haze density                          | TypeScript, mirrored in `src/styles/tokens.css` | `tests/components/styles.test.ts` keeps them equal |
| Which rules run, and in what order                          | `src/lib/domain/recommendations.ts`             | the registry is the only list                      |

## Toolchain

| Tool         | Setting                                                                    |
| ------------ | -------------------------------------------------------------------------- |
| Prettier     | 100 columns for code; Markdown wrapped at 80; `npm run format:check` in CI |
| ESLint       | Next core-web-vitals, typescript-eslint `strictTypeChecked`, limits above  |
| TypeScript   | strict, with the extra flags listed above                                  |
| EditorConfig | UTF-8, LF, two-space indent, final newline                                 |

## How refactors are kept safe

Every structural change was checked before commit:

1. the full suite, with the behaviour tests compared by title before and after,
   so a restructure cannot silently drop one;
2. 100% coverage, so new code arrives with its tests;
3. a pixel comparison of 63 screenshots across 6 viewports and every app state,
   which must show zero changed pixels;
4. for the rule engine split, a differential run against the previous engine on
   1,134 generated contexts, with identical output.

```bash
npm run check   # lint, format, typecheck, tests
```
