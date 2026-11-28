/** Rules that have nothing true to say stay silent: no forecast left means no timing advice, no one sensitive means no names. */
import { expect, it } from "vitest";
import { buildPlan } from "@/lib/domain/plan";
import type { PlanRequest } from "@/lib/schemas";
import { DELHI, air, request } from "../helpers/fixtures";

const ADULTS = {
  children: false,
  elderly: false,
  respiratoryCondition: false,
  heartCondition: false,
  pregnancy: false,
};

it("gives no timing or activity advice when no waking hour is left in the forecast", () => {
  const ids = buildPlan(request(), DELHI, air({ hourly: [] })).facts.map((f) => f.id);
  expect(ids).not.toContain("ventilate");
  expect(ids.filter((id) => id.startsWith("activity-"))).toEqual([]);
});

it("names no one as most at risk when no sensitive member lives at home", () => {
  const home: PlanRequest["home"] = {
    hasPurifier: false,
    cookingFuel: "lpg",
    usesCoilsOrIncense: false,
    indoorSmoking: true,
  };
  const facts = buildPlan(request({ household: ADULTS, home }), DELHI, air()).facts;
  expect(facts.find((f) => f.id === "health-advisory")?.detail).not.toContain("Most at risk");
  expect(facts.find((f) => f.id === "smoking")?.detail).not.toContain("most affected");
});
