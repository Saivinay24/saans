/** A complete plan response for rendering tests: Delhi today, Hindi headline, rule text only. */
import { buildPlan } from "@/lib/domain/plan";
import { verifyNarrative } from "@/lib/domain/verify";
import type { PlanResponse } from "@/lib/services/planService";
import { DELHI, air, request } from "./fixtures";

/** The plan the UI would receive when Gemini is unavailable. */
export function samplePlan(): PlanResponse {
  const plan = buildPlan(request(), DELHI, air());
  const verified = verifyNarrative(null, plan.facts);
  return {
    ...plan,
    facts: verified.facts,
    language: "hi",
    headline: "Very Poor air in Delhi today",
    headlineSource: "rules",
    overview: null,
    aiUsed: false,
    aiVerified: false,
  };
}
