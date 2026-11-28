/** The verifier for whole narratives: grounded AI text is kept, invented numbers fall back to rule text, unknown ids are dropped. */
import { expect, it } from "vitest";
import { verifyNarrative } from "@/lib/domain/verify";
import { facts } from "../helpers/facts";

it("keeps grounded AI text", () => {
  const v = verifyNarrative(
    {
      headline: "Very Poor air, AQI 351",
      overview: "Stay in.",
      items: [
        { id: "ventilate", title: "Title", explanation: "Open up at 15:00 when it is 94 µg/m³." },
      ],
    },
    facts,
  );
  expect(v.headline).toBe("Very Poor air, AQI 351");
  expect(v.facts.find((f) => f.id === "ventilate")).toMatchObject({ source: "ai" });
  expect(v.facts.find((f) => f.id === "health-advisory")).toMatchObject({
    source: "rules",
    explanation: "PM2.5 is 186 µg/m³.",
  });
});

it("falls back to rule text when the AI invents a number", () => {
  const v = verifyNarrative(
    {
      headline: "Air at 999",
      overview: "ok",
      items: [{ id: "ventilate", title: "Title", explanation: "Open windows; it drops 70%." }],
    },
    facts,
  );
  expect(v.headline).toBeNull();
  expect(v.facts.find((f) => f.id === "ventilate")).toMatchObject({ source: "rules" });
  expect(v.rejections.map((r) => r.target)).toEqual(["ventilate", "headline"]);
});

it("drops unknown ids and keeps the first of duplicates", () => {
  const v = verifyNarrative(
    {
      headline: "h",
      overview: "o",
      items: [
        { id: "made-up", title: "Title", explanation: "x" },
        { id: "ventilate", title: "Title", explanation: "first" },
        { id: "ventilate", title: "Title", explanation: "second" },
      ],
    },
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
