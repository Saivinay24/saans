/** The Gemini prompt: computed facts and enums only, never free text from the user, and at-risk members only above Good. */
import { expect, it } from "vitest";
import { buildPlan } from "@/lib/domain/plan";
import { buildPrompt } from "@/lib/services/geminiPrompt";
import { DELHI, air, request } from "../helpers/fixtures";

/** The prompt as data; `toMatchObject` then checks the fields (arrays element by element). */
const parsed = (text: string): unknown => JSON.parse(text);

const plan = buildPlan(request(), DELHI, air());

it("sends only computed facts and enums, never free text from the user", () => {
  expect(parsed(buildPrompt(plan, "hi"))).toMatchObject({
    language: "Hindi",
    place: "Delhi",
    facts: plan.facts.map((f) => ({ id: f.id })),
  });
});

it("names vulnerable members only when the air is above Good", () => {
  const withKids = buildPlan(
    request({
      household: {
        children: true,
        elderly: false,
        respiratoryCondition: false,
        heartCondition: false,
        pregnancy: false,
      },
    }),
    DELHI,
    air(),
  );
  expect(parsed(buildPrompt(withKids, "en"))).toMatchObject({
    mostAtRisk: withKids.aqi.category.level > 0 ? ["children"] : [],
  });
  const goodDay = {
    ...withKids,
    aqi: { ...withKids.aqi, category: { ...withKids.aqi.category, level: 0, label: "Good" } },
  };
  expect(parsed(buildPrompt(goodDay, "en"))).toMatchObject({ mostAtRisk: [] });
});
