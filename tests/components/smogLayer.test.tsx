/**
 * The smog backdrop: decorative and hidden from assistive tech, clear before a plan, thicker with each CPCB band,
 * and the figure wears a mask from Poor up, matching the N95 advice.
 * @vitest-environment jsdom
 */
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

afterEach(cleanup);

describe("smog layer", async () => {
  const { SmogLayer, smogDensity, SMOG_DENSITY, wearsMask } = await import("@/components/SmogLayer");

  it("figure breathes in clean air and wears a mask from Poor up, matching the N95 advice", () => {
    expect([null, 0, 1, 2, 3, 4, 5].map(wearsMask)).toEqual([false, false, false, false, true, true, true]);
    const { container, rerender } = render(<SmogLayer level={1} />);
    expect(container.querySelector(".figure")?.getAttribute("data-air")).toBe("clean");
    rerender(<SmogLayer level={3} />);
    expect(container.querySelector(".figure")?.getAttribute("data-air")).toBe("masked");
  });

  it("is decorative: hidden from assistive tech", () => {
    const { container } = render(<SmogLayer level={4} />);
    const layer = container.querySelector(".smog");
    expect(layer?.getAttribute("aria-hidden")).toBe("true");
    expect(layer?.getAttribute("data-level")).toBe("4");
  });

  it("is clear before a plan and thickens with every CPCB band, capped for contrast", () => {
    expect(smogDensity(null)).toBe(0);
    const levels = [0, 1, 2, 3, 4, 5].map(smogDensity);
    expect(levels.slice(1).every((d, i) => d > (levels[i] ?? Infinity))).toBe(true);
    expect(Math.max(...SMOG_DENSITY)).toBeLessThanOrEqual(0.8);
    expect(smogDensity(9)).toBe(SMOG_DENSITY[5]);
  });
});
