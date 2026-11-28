/** Impact maths and household risk: inhaled dose, indoor PM2.5 with a purifier, commute CO2, and who is most sensitive. */
import { describe, expect, it } from "vitest";
import {
  bestCommuteSwitch,
  estimatedIndoorPm25,
  inhaledDoseUg,
  percentReduction,
  weeklyCommuteCo2Kg,
} from "@/lib/domain/impact";
import { householdRisk, sensitiveMembers } from "@/lib/domain/risk";

const NOBODY = {
  children: false,
  elderly: false,
  respiratoryCondition: false,
  heartCondition: false,
  pregnancy: false,
};

describe("impact maths", () => {
  it("computes inhaled dose as concentration x rate x time", () => {
    expect(inhaledDoseUg(100, 1.6, 1)).toBeCloseTo(160);
    expect(inhaledDoseUg(-10, 1, 1)).toBe(0);
  });

  it("reports whole-number percentage reductions and never negative savings", () => {
    expect(percentReduction(250, 100)).toBe(60);
    expect(percentReduction(100, 150)).toBe(0);
    expect(percentReduction(0, 0)).toBe(0);
  });

  it("estimates indoor PM2.5 with and without a purifier", () => {
    expect(estimatedIndoorPm25(200, false)).toBe(140);
    expect(estimatedIndoorPm25(200, true)).toBe(70);
  });

  it("computes weekly commute CO2", () => {
    expect(weeklyCommuteCo2Kg("car", 20, 5)).toBeCloseTo(14);
    expect(weeklyCommuteCo2Kg("none", 20, 5)).toBe(0);
  });
});

describe("bestCommuteSwitch", () => {
  it("sends long car commutes to public transport, costed at the conservative bus factor", () => {
    const s = bestCommuteSwitch("car", 18, 5);
    expect(s).toMatchObject({
      to: "publicTransport",
      weeklyKgSaved: 10.4,
      yearlyKgSaved: 538,
      percentSaved: 82,
    });
  });

  it("suggests walking or cycling for short trips", () => {
    expect(bestCommuteSwitch("twoWheeler", 4, 5)).toMatchObject({
      to: "walkOrCycle",
      percentSaved: 100,
    });
  });

  it("returns null for low-emission or absent commutes", () => {
    expect(bestCommuteSwitch("metro", 20, 5)).toBeNull();
    expect(bestCommuteSwitch("car", 0, 5)).toBeNull();
    expect(bestCommuteSwitch("car", 10, 0)).toBeNull();
  });
});

describe("household risk", () => {
  it("names sensitive members in a fixed order", () => {
    expect(sensitiveMembers({ ...NOBODY, elderly: true, children: true })).toEqual([
      "children",
      "older adults",
    ]);
  });

  it("follows the AQI band and steps up for sensitive members, capped", () => {
    expect(householdRisk(0, NOBODY)).toBe("low");
    // Good air is minimal impact for everyone: a child at home does not raise it.
    expect(householdRisk(0, { ...NOBODY, children: true })).toBe("low");
    expect(householdRisk(1, { ...NOBODY, children: true })).toBe("moderate");
    expect(householdRisk(2, NOBODY)).toBe("moderate");
    expect(householdRisk(4, NOBODY)).toBe("high");
    expect(householdRisk(4, { ...NOBODY, pregnancy: true })).toBe("very high");
    expect(householdRisk(5, { ...NOBODY, children: true })).toBe("very high");
  });
});
