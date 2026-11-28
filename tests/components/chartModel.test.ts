/** The chart model: what the screen reader hears, the hovered and cleanest hours, and the colours at the edges. */
import { expect, it } from "vitest";
import { chartModel } from "@/components/forecast/chartModel";
import { GLOW, glowAt } from "@/components/forecast/palette";
import { hourly, winterCurve } from "../helpers/fixtures";

const points = hourly(winterCurve).slice(0, 12);

it("names the cleanest waking hour only when there is one", () => {
  const first = points[0]?.time ?? "";
  expect(chartModel(points, first, null).label).toContain("Cleanest waking hour");
  expect(chartModel(points, null, null).label).not.toContain("Cleanest");
  expect(chartModel(points, null, null).label).toContain("next 12 hours");
});

it("marks the hovered hour, and nothing when the pointer is away", () => {
  expect(chartModel(points, null, 4).hovered).toMatchObject({ index: 4, point: points[4] });
  expect(chartModel(points, null, null).hovered).toBeUndefined();
});

it("still draws an empty forecast in the clean-air colour, with no markers", () => {
  const model = chartModel([], null, null);
  expect(model.nowColor).toBe(GLOW[0]);
  expect(model.best).toBeUndefined();
});

it("gives a missing band level (NaN) the clean-air glow", () => {
  expect(glowAt(Number.NaN)).toBe(GLOW[0]);
});
