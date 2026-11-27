import "server-only";
import { buildPlan, type Plan, type Place } from "@/lib/domain/plan";
import { verifyNarrative, type NarratedFact } from "@/lib/domain/verify";
import { getAirQuality } from "@/lib/services/airQuality";
import { narratePlan, type GenerateJson } from "@/lib/services/gemini";
import { geocodeCity } from "@/lib/services/geocode";
import type { PlanRequest } from "@/lib/schemas";

export interface PlanResponse extends Omit<Plan, "facts"> {
  readonly headline: string;
  readonly overview: string | null;
  readonly facts: NarratedFact[];
  /** True when every explanation shown came from Gemini and passed verification. */
  readonly aiVerified: boolean;
  readonly aiUsed: boolean;
}

export interface PlanDeps {
  readonly fetchImpl?: typeof fetch;
  readonly generate?: GenerateJson;
}

async function resolvePlace(location: PlanRequest["location"], fetchImpl?: typeof fetch): Promise<Place> {
  if ("city" in location) return geocodeCity(location.city, fetchImpl);
  return { name: "Your location", lat: location.lat, lon: location.lon };
}

/** End to end: locate, fetch air, run the rules, narrate with Gemini, verify, merge. */
export async function createPlan(request: PlanRequest, deps: PlanDeps = {}): Promise<PlanResponse> {
  const place = await resolvePlace(request.location, deps.fetchImpl);
  const air = await getAirQuality(place.lat, place.lon, deps.fetchImpl);
  const plan = buildPlan(request, place, air);
  const narrative = await narratePlan(plan, request.language, deps.generate);
  const verified = verifyNarrative(narrative, plan.facts);
  if (verified.rejections.length > 0) console.warn("[saans] AI text rejected by verifier", { rejections: verified.rejections });
  const aiUsed = narrative !== null;
  return {
    ...plan,
    facts: verified.facts,
    headline: verified.headline ?? `${plan.aqi.category.label} air in ${plan.place.name} today`,
    overview: verified.overview,
    aiUsed,
    aiVerified: aiUsed && verified.facts.every((f) => f.source === "ai"),
  };
}
