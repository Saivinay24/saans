import { describe, expect, it } from "vitest";
import type { Fact } from "@/lib/domain/recommendations";
import { extractNumbers, ungroundedNumbers, verifyNarrative } from "@/lib/domain/verify";

const facts: Fact[] = [
  { id: "health-advisory", category: "health", title: "Air is Very Poor (AQI 351)", detail: "PM2.5 is 186 µg/m³.", numbers: [351, 186] },
  { id: "ventilate", category: "indoor", title: "Air out at 3 PM", detail: "Open windows at 3 PM (94 µg/m³).", numbers: [94, 15, 3] },
];

describe("extractNumbers", () => {
  it("ignores digits that belong to names like PM2.5, N95 and CO2", () => {
    expect(extractNumbers("PM2.5 and PM 10 with an N95 cut CO2 and NO2 by 80%")).toEqual([80]);
  });

  it("normalises Indic digits and thousands separators", () => {
    expect(extractNumbers("AQI ३५१ है")).toEqual([351]);
    expect(extractNumbers("১৮৬ µg")).toEqual([186]);
    expect(extractNumbers("about 1,040 kg")).toEqual([1040]);
  });
});

describe("ungroundedNumbers", () => {
  it("accepts figures within rounding tolerance and rejects invented ones", () => {
    expect(ungroundedNumbers("about 94 µg/m³ at 3 PM", [94, 3])).toEqual([]);
    expect(ungroundedNumbers("cuts exposure by 90%", [94, 3])).toEqual([90]);
  });
});

describe("verifyNarrative", () => {
  it("keeps grounded AI text", () => {
    const v = verifyNarrative(
      { headline: "Very Poor air, AQI 351", overview: "Stay in.", items: [{ id: "ventilate", explanation: "Open up at 15:00 when it is 94 µg/m³." }] },
      facts,
    );
    expect(v.headline).toBe("Very Poor air, AQI 351");
    expect(v.facts.find((f) => f.id === "ventilate")).toMatchObject({ source: "ai" });
    expect(v.facts.find((f) => f.id === "health-advisory")).toMatchObject({ source: "rules", explanation: "PM2.5 is 186 µg/m³." });
  });

  it("falls back to rule text when the AI invents a number", () => {
    const v = verifyNarrative({ headline: "Air at 999", overview: "ok", items: [{ id: "ventilate", explanation: "Open windows; it drops 70%." }] }, facts);
    expect(v.headline).toBeNull();
    expect(v.facts.find((f) => f.id === "ventilate")).toMatchObject({ source: "rules" });
    expect(v.rejections.map((r) => r.target)).toEqual(["ventilate", "headline"]);
  });

  it("drops unknown ids and keeps the first of duplicates", () => {
    const v = verifyNarrative(
      { headline: "h", overview: "o", items: [{ id: "made-up", explanation: "x" }, { id: "ventilate", explanation: "first" }, { id: "ventilate", explanation: "second" }] },
      facts,
    );
    expect(v.facts.find((f) => f.id === "ventilate")?.explanation).toBe("first");
    expect(v.rejections).toEqual([{ target: "made-up", reason: "unknown fact id" }]);
  });

  it("serves the full rule-based plan when there is no narrative", () => {
    const v = verifyNarrative(null, facts);
    expect(v.facts.every((f) => f.source === "rules")).toBe(true);
    expect(v.headline).toBeNull();
  });
});
