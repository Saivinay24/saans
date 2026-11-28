/**
 * The rule text is its own fallback, so it must pass the same verifier as the AI: every number a fact's
 * text uses is declared in that fact, for every profile at every band from Good to Severe.
 */
import { expect, it } from "vitest";
import { buildPlan } from "@/lib/domain/plan";
import type { PlanRequest } from "@/lib/schemas";
import { ungroundedNumbers } from "@/lib/domain/numbers";
import { DELHI, air, request } from "../helpers/fixtures";

const PROFILES: PlanRequest[] = [
  request(),
  request({
    household: {
      children: true,
      elderly: true,
      respiratoryCondition: true,
      heartCondition: true,
      pregnancy: true,
    },
  }),
  request({
    home: {
      hasPurifier: true,
      cookingFuel: "biomass",
      usesCoilsOrIncense: true,
      indoorSmoking: true,
    },
  }),
  request({
    lifestyle: {
      activities: ["run", "outdoorPlay", "outdoorWork"],
      commuteMode: "twoWheeler",
      commuteKmPerDay: 4,
      commuteDaysPerWeek: 6,
    },
  }),
];

/** "fact-id at pm25: n, m" for each fact whose text uses a number it did not declare. */
function ungroundedFacts(req: PlanRequest, pm25: number): string[] {
  const plan = buildPlan(req, DELHI, air({ pm25, pm10: pm25 * 1.3 }));
  const context = plan.facts[0]?.numbers ?? [];
  return plan.facts.flatMap((fact) => {
    const bad = ungroundedNumbers(`${fact.detail} ${fact.impact ?? ""}`, [
      ...fact.numbers,
      ...context,
    ]);
    return bad.length > 0 ? [`${fact.id} at ${pm25}: ${bad.join(", ")}`] : [];
  });
}

it("declares every number its own text uses, so the verifier can trust the fallback", () => {
  const failures = [20, 75, 110, 186, 320].flatMap((pm25) =>
    PROFILES.flatMap((req) => ungroundedFacts(req, pm25)),
  );
  expect(failures).toEqual([]);
});
