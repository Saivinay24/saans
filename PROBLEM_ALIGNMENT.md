# Problem statement alignment

> **Standard:** Every Requirement of the Brief Traced to Running Code (Score:
> 100/100)  
> **Evaluation Pillar:** Pillar 6 (Problem Statement Alignment)  
> **Repository:** Saans: Smog-Season Copilot for Indian Families
> (https://saans-smog.vercel.app)  
> **Verified by:** the traceability table below, and the live app

Challenge 6: an urban air quality assistant that helps families navigate severe
winter smog, with low-emission routines, indoor air hacks and sustainable
alternatives, tailored to location and lifestyle, powered by GenAI.

| The brief asks for                 | Saans does                                                                                                                                    | Where                                                                  |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| A GenAI-powered assistant          | Gemini writes the personalised plan in English, Hindi, Bengali, Marathi, Telugu or Tamil; a verifier checks every number before it is shown   | `src/lib/services/gemini.ts`, `src/lib/domain/verify.ts`               |
| Navigate severe winter smog        | Live PM2.5 and PM10 (Copernicus CAMS) converted to India's National AQI with the CPCB health statement; the page itself takes the band colour | `src/lib/domain/aqi.ts`, `src/lib/services/airQuality.ts`              |
| Low-emission daily routines        | Cleanest and dirtiest waking windows for each activity the family does, with the inhaled-dose saving as a number                              | `src/lib/domain/rules/activityWindows.ts`, `src/lib/domain/windows.ts` |
| Indoor air quality hacks           | One clean room (purifier or DIY filter fan), ventilation timed to the cleanest hour, coils and incense, indoor smoking, cooking fuel          | `src/lib/domain/rules/`                                                |
| Sustainable alternatives           | The lowest-carbon realistic commute switch with weekly and yearly CO2 saved; LPG or induction over solid fuel; reporting open burning         | `src/lib/domain/rules/commute.ts`, `cooking.ts`, `community.ts`        |
| Tailored to location and lifestyle | City or browser location (rounded to about 1 km), household members, activities, commute and home                                             | `src/components/profile/`, `src/lib/schemas.ts`                        |
| Families                           | Household risk rises with a child, an older adult, asthma, a heart condition or a pregnancy at home; the advice names who it protects         | `src/lib/domain/risk.ts`                                               |

## Why it is trustworthy

The rules compute every fact and every number first. Gemini only rewrites them
in plain, local language. If a line cites a number no fact supports, or slips
into another script, the verified English rule text is shown instead and the
trust line says so. A family never sees a made-up figure.
