/** The rules engine on the family's profile: home sources, commute switches, unique ids, and every fallback number declared. */
import { describe, expect, it } from "vitest";
import { buildPlan } from "@/lib/domain/plan";
import type { PlanRequest } from "@/lib/schemas";
import { ungroundedNumbers } from "@/lib/domain/verify";
import { DELHI, air, request } from "../helpers/fixtures";

const ids = (req: PlanRequest, pm25 = 186) => buildPlan(req, DELHI, air({ pm25 })).facts.map((f) => f.id);

describe("rules engine", () => {
  it("reacts to the home profile", () => {
    expect(ids(request())).toContain("coils-incense");
    expect(ids(request({ home: { hasPurifier: true, cookingFuel: "electric", usesCoilsOrIncense: false, indoorSmoking: true } }))).toEqual(
      expect.arrayContaining(["smoking"]),
    );
    expect(ids(request({ home: { hasPurifier: false, cookingFuel: "electric", usesCoilsOrIncense: false, indoorSmoking: false } }))).not.toContain("cooking");
    const biomass = buildPlan(request({ home: { hasPurifier: false, cookingFuel: "biomass", usesCoilsOrIncense: false, indoorSmoking: false } }), DELHI, air());
    expect(biomass.facts.find((f) => f.id === "cooking")?.category).toBe("alternative");
  });

  it("offers a commute switch only for private vehicles", () => {
    expect(ids(request())).toContain("commute");
    expect(ids(request({ lifestyle: { activities: [], commuteMode: "metro", commuteKmPerDay: 20, commuteDaysPerWeek: 5 } }))).not.toContain("commute");
  });

  it("produces unique ids", () => {
    const all = ids(
      request({
        lifestyle: {
          activities: ["morningWalk", "run", "schoolRun", "outdoorPlay", "outdoorWork"],
          commuteMode: "car",
          commuteKmPerDay: 30,
          commuteDaysPerWeek: 6,
        },
      }),
    );
    expect(new Set(all).size).toBe(all.length);
  });
});

describe("rules engine grounding", () => {
  it("declares every number its own text uses, so the verifier can trust the fallback", () => {
    const profiles: PlanRequest[] = [
      request(),
      request({ household: { children: true, elderly: true, respiratoryCondition: true, heartCondition: true, pregnancy: true } }),
      request({ home: { hasPurifier: true, cookingFuel: "biomass", usesCoilsOrIncense: true, indoorSmoking: true } }),
      request({ lifestyle: { activities: ["run", "outdoorPlay", "outdoorWork"], commuteMode: "twoWheeler", commuteKmPerDay: 4, commuteDaysPerWeek: 6 } }),
    ];
    for (const pm25 of [20, 75, 110, 186, 320]) {
      for (const req of profiles) {
        const plan = buildPlan(req, DELHI, air({ pm25, pm10: pm25 * 1.3 }));
        const context = plan.facts[0]?.numbers ?? [];
        for (const fact of plan.facts) {
          expect(ungroundedNumbers(`${fact.detail} ${fact.impact ?? ""}`, [...fact.numbers, ...context]), `${fact.id} at ${pm25}`).toEqual([]);
        }
      }
    }
  });
});
