/** The closed question bars: each shows its answer in a few words, so the whole profile reads at a glance. */
import { expect, it } from "vitest";
import { INITIAL_FORM } from "@/components/formState";
import { answerSummaries } from "@/components/profile/options";

it("summarises a located, adults-only household with every indoor source", () => {
  const [where, people, outside, home] = answerSummaries({
    ...INITIAL_FORM,
    coords: { lat: 26.85, lon: 80.95 },
    language: "hi",
    children: false,
    activities: [],
    commuteMode: "metro",
    hasPurifier: true,
    cookingFuel: "biomass",
    usesCoilsOrIncense: true,
    indoorSmoking: true,
  });
  expect(where).toBe("Your location, Hindi");
  expect(people).toBe("Adults only");
  expect(outside).toBe("Metro");
  expect(home).toMatch(/, purifier, coils or incense, smoking indoors$/);
});

it("asks for a city when none is typed and no location is shared", () => {
  expect(answerSummaries({ ...INITIAL_FORM, city: "  " })[0]).toBe("No city yet, English");
});
