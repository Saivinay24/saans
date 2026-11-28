/** End to end plan: locate, fetch air, run the rules, narrate, verify, merge. Server-only. */
import "server-only";
import { buildPlan, type Plan, type Place } from "@/lib/domain/plan";
import { verifyNarrative, type ExplanationSource, type NarratedFact } from "@/lib/domain/verify";
import { getAirQuality } from "@/lib/services/airQuality";
import { narratePlan, type GenerateJson } from "@/lib/services/gemini";
import { geocodeCity } from "@/lib/services/geocode";
import type { LanguageCode, PlanRequest } from "@/lib/schemas";
import { logger } from "@/lib/logger";

/** What the API returns: the plan with verified narration, the headline's source, and whether AI was used. */
export interface PlanResponse extends Omit<Plan, "facts"> {
  /** BCP-47 code of the AI text, so the UI can set `lang` for screen readers. */
  readonly language: LanguageCode;
  readonly headline: string;
  /** "rules" when the English fallback headline is shown. */
  readonly headlineSource: ExplanationSource;
  readonly overview: string | null;
  readonly facts: NarratedFact[];
  /** True when every explanation shown came from Gemini and passed verification. */
  readonly aiVerified: boolean;
  readonly aiUsed: boolean;
}

/** Injectable network and model, so tests run with fakes and never touch the internet. */
export interface PlanDeps {
  readonly fetchImpl?: typeof fetch;
  readonly generate?: GenerateJson;
}

async function resolvePlace(
  location: PlanRequest["location"],
  fetchImpl?: typeof fetch,
): Promise<Place> {
  if ("city" in location) return geocodeCity(location.city, fetchImpl);
  return { name: "Your location", lat: location.lat, lon: location.lon };
}

/** End to end: locate, fetch air, run the rules, narrate with Gemini, verify, merge. */
export async function createPlan(request: PlanRequest, deps: PlanDeps = {}): Promise<PlanResponse> {
  const place = await resolvePlace(request.location, deps.fetchImpl);
  const air = await getAirQuality(place.lat, place.lon, deps.fetchImpl);
  const plan = buildPlan(request, place, air);
  const narrative = await narratePlan(plan, request.language, deps.generate);
  const verified = verifyNarrative(narrative, plan.facts, request.language);
  if (verified.rejections.length > 0)
    logger.warn("AI text rejected by verifier", { rejections: verified.rejections });
  const aiUsed = narrative !== null;
  return {
    ...plan,
    facts: verified.facts,
    language: request.language,
    headline: verified.headline ?? `${plan.aqi.category.label} air in ${plan.place.name} today`,
    headlineSource: verified.headline ? "ai" : "rules",
    overview: verified.overview,
    aiUsed,
    aiVerified: aiUsed && verified.facts.every((f) => f.source === "ai"),
  };
}
