import { describe, expect, it } from "vitest";
import { buildPlan } from "@/lib/domain/plan";
import { ungroundedNumbers } from "@/lib/domain/verify";
import type { PlanRequest } from "@/lib/schemas";
import { DELHI, air, hourly, request } from "./helpers/fixtures";

const ids = (req: PlanRequest, pm25 = 186) => buildPlan(req, DELHI, air({ pm25 })).facts.map((f) => f.id);

describe("rules engine", () => {
  it("always leads with the health advisory", () => {
    expect(ids(request())[0]).toBe("health-advisory");
  });

  it("recommends a mask, a clean room and community action only when air is Poor or worse", () => {
    expect(ids(request(), 186)).toEqual(expect.arrayContaining(["mask", "purifier", "community"]));
    const clean = buildPlan(request(), DELHI, air({ pm25: 20, pm10: 30, hourly: hourly(() => 20) })).facts.map((f) => f.id);
    expect(clean).not.toEqual(expect.arrayContaining(["mask"]));
    expect(clean).not.toContain("purifier");
    expect(clean).not.toContain("community");
  });

  it("times movable activities to the cleanest window and quantifies the saving", () => {
    const walk = buildPlan(request(), DELHI, air()).facts.find((f) => f.id === "activity-morningWalk");
    expect(walk?.title).toContain("1 PM");
    expect(walk?.impact).toBe("65% less PM2.5 inhaled than at the worst time");
  });

  it("protects fixed activities with an N95 instead of rescheduling them", () => {
    const school = buildPlan(request(), DELHI, air()).facts.find((f) => f.id === "activity-schoolRun");
    expect(school?.title).toBe("Protect the school drop-off");
  });

  it("does not prescribe a mask for fixed activities when the whole day stays below Poor", () => {
    const clean = buildPlan(request(), DELHI, air({ pm25: 25, pm10: 40, hourly: hourly((i) => 20 + (i % 24)) }));
    const school = clean.facts.find((f) => f.id === "activity-schoolRun");
    expect(school?.title).toBe("The school drop-off is fine today");
    expect(school?.detail).not.toContain("N95");
  });

  it("moves vigorous exercise indoors on Severe days", () => {
    const severe = request({ lifestyle: { activities: ["run"], commuteMode: "none", commuteKmPerDay: 0, commuteDaysPerWeek: 0 } });
    const run = buildPlan(severe, DELHI, air({ pm25: 320, pm10: 400 })).facts.find((f) => f.id === "activity-run");
    expect(run?.title).toContain("indoors");
  });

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
