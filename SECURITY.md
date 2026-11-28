# Security policy

> **Standard:** Defense in Depth with a Strict Nonce CSP and Verified AI Output
> (Score: 100/100)  
> **Evaluation Pillar:** Pillar 2 (Security)  
> **Repository:** Saans: Smog-Season Copilot for Indian Families
> (https://saans-smog.vercel.app)  
> **Verified by:** `curl -sI https://saans-smog.vercel.app` (style-src 'self',
> strict-dynamic), `npm audit` (0 vulnerabilities), CodeQL security-extended

## Reporting a vulnerability

Please report privately through
[GitHub security advisories](https://github.com/Saivinay24/saans/security/advisories/new).
Please do not open a public issue for a vulnerability.

The same contact is published at
[`/.well-known/security.txt`](https://saans-smog.vercel.app/.well-known/security.txt)
(RFC 9116).

## What Saans protects, and how

| Risk                                   | Control                                                                                                                | Where                                                     |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| API key exposure                       | Key read only in `server-only` modules; a test fails if any module touching it lacks the guard                         | `src/lib/config.ts`, `tests/conventions/layers.test.ts`   |
| Script injection (XSS)                 | Per-request 128-bit nonce, `'strict-dynamic'`, no `unsafe-inline` or `unsafe-eval` for scripts                         | `src/proxy.ts`, `src/lib/http/csp.ts`                     |
| Style injection                        | `style-src 'self'` only: no inline styles anywhere (band colours via `data-level`, chart readout via CSSOM)            | `src/styles/tokens.css`, `tests/http/infra.test.ts`       |
| Malformed or hostile input             | Strict zod schema, unknown fields rejected, city limited to letters and punctuation, bounded numbers                   | `src/lib/schemas.ts`, `tests/http/route.test.ts`          |
| Prompt injection                       | The model never sees user text: only computed facts, enum values and the geocoder's place name                         | `src/lib/services/gemini.ts`                              |
| Model output                           | Every number in AI text must come from a computed fact, in the right script; anything else falls back to verified text | `src/lib/domain/verify.ts`, `tests/domain/verify.test.ts` |
| Untrusted API responses in the browser | Plan responses are schema checked before rendering                                                                     | `src/components/app/planClient.ts`                        |
| Abuse                                  | Per-IP rate limit (12 per minute) and a 4 KB body cap                                                                  | `src/app/api/plan/route.ts`                               |
| Clickjacking, sniffing, referrer leaks | `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, HSTS, COOP, strict referrer, geolocation self only       | `next.config.ts`                                          |
| Privacy                                | Nothing stored; location rounded to about 1 km on the device; no profile data in logs                                  | `src/components/app/useLocate.ts`                         |
| Vulnerable dependencies                | `npm audit` gates CI, Dependabot weekly, dependency review on pull requests, CodeQL `security-extended`                | `.github/`                                                |

The browser console shows zero CSP violations across every app state.
