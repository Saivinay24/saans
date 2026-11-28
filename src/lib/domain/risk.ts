/** Household risk for today from the AQI band and who at home is sensitive. */
import { HouseholdSchema, type Household } from "@/lib/schemas";

/** How exposed the household is today, from low to very high. */
export type RiskLevel = "low" | "moderate" | "high" | "very high";

const RISK_LEVELS: readonly RiskLevel[] = ["low", "moderate", "high", "very high"];

/** Plain-language names for the sensitive groups CPCB singles out. Order sets display order. */
const SENSITIVE_LABELS: Readonly<Record<keyof Household, string>> = {
  children: "children",
  elderly: "older adults",
  respiratoryCondition: "someone with asthma or a lung condition",
  heartCondition: "someone with a heart condition",
  pregnancy: "a pregnant family member",
};

/** The vulnerable people in this household, in display form. */
export function sensitiveMembers(household: Household): string[] {
  return HouseholdSchema.keyof()
    .options.filter((key) => household[key])
    .map((key) => SENSITIVE_LABELS[key]);
}

/**
 * Household risk for today. Base risk follows the AQI band
 * (Good/Satisfactory = low, Moderate = moderate, Poor/Very Poor = high, Severe = very high);
 * any sensitive member raises it one step, capped at "very high", except in Good air: CPCB rates Good as
 * "minimal impact" for everyone, so a child at home does not make a Good day risky.
 */
export function householdRisk(categoryLevel: number, household: Household): RiskLevel {
  const base = categoryLevel <= 1 ? 0 : categoryLevel === 2 ? 1 : categoryLevel <= 4 ? 2 : 3;
  const bump = categoryLevel > 0 && sensitiveMembers(household).length > 0 ? 1 : 0;
  // A sensitive member on a Severe day steps past the top of the scale; "very high" is the cap.
  return RISK_LEVELS[base + bump] ?? "very high";
}
