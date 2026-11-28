/** The contract every recommendation rule implements, and the facts rules return. */
import type { AqiResult } from "@/lib/domain/aqi";
import type { RiskLevel } from "@/lib/domain/risk";
import type { HourlyPoint } from "@/lib/domain/windows";
import type { PlanRequest } from "@/lib/schemas";

/** Which plan section a fact belongs to. */
export type FactCategory = "health" | "routine" | "indoor" | "alternative" | "community";

/**
 * One verified recommendation. `detail` is the deterministic English text and the fallback;
 * `numbers` is every figure the detail uses, the only figures an AI explanation may cite.
 */
export interface Fact {
  readonly id: string;
  readonly category: FactCategory;
  readonly title: string;
  readonly detail: string;
  readonly impact?: string;
  readonly numbers: readonly number[];
}

/** Everything a rule may read. Built once per request. */
export interface RuleContext {
  readonly request: PlanRequest;
  readonly aqi: AqiResult;
  readonly pm25: number;
  readonly forecast: readonly HourlyPoint[];
  readonly risk: RiskLevel;
  readonly sensitive: readonly string[];
}

/** A rule returns zero or more facts. Rules are pure and independent: add one by appending to RULES. */
export type Rule = (ctx: RuleContext) => Fact[];

/** CPCB Poor and above: the level where the plan tells people to wear an N95. */
export const POOR_LEVEL = 3;
