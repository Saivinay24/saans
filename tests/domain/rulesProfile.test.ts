/** The rules engine on the family's profile: home sources, commute switches, and unique ids. */
import { expect, it } from "vitest";
import { buildPlan } from "@/lib/domain/plan";
import type { PlanRequest } from "@/lib/schemas";
import { DELHI, air, request } from "../helpers/fixtures";

type Home = PlanRequest["home"];
type Lifestyle = PlanRequest["lifestyle"];

const ids = (req: PlanRequest, pm25 = 186) =>
  buildPlan(req, DELHI, air({ pm25 })).facts.map((f) => f.id);

const SMOKER: Home = {
  hasPurifier: true,
  cookingFuel: "electric",
  usesCoilsOrIncense: false,
  indoorSmoking: true,
};
const ELECTRIC: Home = { ...SMOKER, hasPurifier: false, indoorSmoking: false };
const BIOMASS: Home = { ...ELECTRIC, cookingFuel: "biomass" };
const METRO: Lifestyle = {
  activities: [],
  commuteMode: "metro",
  commuteKmPerDay: 20,
  commuteDaysPerWeek: 5,
};
const EVERYTHING: Lifestyle = {
  activities: ["morningWalk", "run", "schoolRun", "outdoorPlay", "outdoorWork"],
  commuteMode: "car",
  commuteKmPerDay: 30,
  commuteDaysPerWeek: 6,
};

it("reacts to the home profile", () => {
  expect(ids(request())).toContain("coils-incense");
  expect(ids(request({ home: SMOKER }))).toEqual(expect.arrayContaining(["smoking"]));
  expect(ids(request({ home: ELECTRIC }))).not.toContain("cooking");
  const biomass = buildPlan(request({ home: BIOMASS }), DELHI, air());
  expect(biomass.facts.find((f) => f.id === "cooking")?.category).toBe("alternative");
});

it("offers a commute switch only for private vehicles", () => {
  expect(ids(request())).toContain("commute");
  expect(ids(request({ lifestyle: METRO }))).not.toContain("commute");
});

it("produces unique ids", () => {
  const all = ids(request({ lifestyle: EVERYTHING }));
  expect(new Set(all).size).toBe(all.length);
});
