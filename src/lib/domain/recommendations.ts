/**
 * The recommendation engine: an ordered registry of independent, pure rules (one per file in rules/).
 * Every fact a rule returns carries the exact numbers its text uses, so the verifier can check AI wording.
 */
import { activityWindows } from "./rules/activityWindows";
import { coilsAndIncense } from "./rules/coilsAndIncense";
import { community } from "./rules/community";
import { commute } from "./rules/commute";
import { cooking } from "./rules/cooking";
import { healthAdvisory } from "./rules/healthAdvisory";
import { indoorSmoking } from "./rules/indoorSmoking";
import { maskOutdoors } from "./rules/maskOutdoors";
import { purifier } from "./rules/purifier";
import type { Fact, Rule, RuleContext } from "./rules/types";
import { ventilationTiming } from "./rules/ventilationTiming";

/** The rule types, re-exported so callers import the engine from one place. */
export {
  POOR_LEVEL,
  type Fact,
  type FactCategory,
  type Rule,
  type RuleContext,
} from "./rules/types";

/** Ordered registry: order sets display order. Add a rule by writing its file and appending it here. */
export const RULES: readonly Rule[] = [
  healthAdvisory,
  maskOutdoors,
  activityWindows,
  purifier,
  ventilationTiming,
  coilsAndIncense,
  indoorSmoking,
  cooking,
  commute,
  community,
];

/** Run every rule and return the facts in registry order. Ids are unique by construction. */
export function buildFacts(ctx: RuleContext): Fact[] {
  return RULES.flatMap((rule) => rule(ctx));
}
