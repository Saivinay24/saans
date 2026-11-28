# Efficiency

> **Standard:** One Model Call per Plan, Cached at Every Layer (Score:
> 100/100)  
> **Evaluation Pillar:** Pillar 3 (Efficiency)  
> **Repository:** Saans: Smog-Season Copilot for Indian Families
> (https://saans-smog.vercel.app)  
> **Verified by:** `evidence/smoke.sh`: live p50 3.2 s, p95 4.2 s, cached 0.1 s
> across 16 plans

| What           | How                                                                                                                                                                       | Where                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Air data       | Cached per ~1 km cell for 10 minutes (the provider updates hourly)                                                                                                        | `src/lib/services/airQuality.ts`                 |
| Geocoding      | Cached 24 hours                                                                                                                                                           | `src/lib/services/geocode.ts`                    |
| AI narrative   | One model call per plan, cached by prompt hash for 10 minutes; fastest adequate model (Flash-Lite)                                                                        | `src/lib/services/gemini.ts`                     |
| Caches         | Size-capped, failures never cached                                                                                                                                        | `src/lib/cache.ts`                               |
| Upstream calls | Hard timeouts; on a Gemini timeout the verified rule text is served at once                                                                                               | `src/lib/http/fetchJson.ts`, `src/lib/config.ts` |
| Window search  | Single pass, O(n) sliding sum                                                                                                                                             | `src/lib/domain/windows.ts`                      |
| Rules          | Pure functions over precomputed context; microseconds                                                                                                                     | `src/lib/domain/rules/`                          |
| Client bundle  | Two runtime dependencies beyond Next and React: `zod` (validation, server and browser) and `@google/genai` (server only). The chart is hand-written SVG, no chart library | `src/components/forecast/`                       |
| Rendering      | The chart geometry is computed once per render from pure functions; native `<details>` for the form, no script for open and close                                         | `src/components/profile/controls.tsx`            |
| Region         | Deployed in Mumbai (`bom1`), near the users and the data                                                                                                                  | `vercel.json`                                    |

## Measured

Live on Vercel `bom1`, 16 plans across 4 cities and 4 languages (2026-11-28
18:36 IST): p50 **3.2 s**, p95 **4.2 s** for a full plan including Gemini, with
133 of 136 AI lines passing the verifier; a repeat request served from cache
returns in about **0.1 s**.
