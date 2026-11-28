/** The forecast chart's numbers, tested without rendering: the curve, the scales, the band colours. */
import { describe, expect, it } from "vitest";
import {
  bandStops,
  chartScale,
  curtains,
  focusRange,
  indexAt,
  PLOT_H,
  W,
} from "@/components/forecast/geometry";
import { monotonePath, pairs } from "@/components/forecast/curve";
import { GLOW, glowAt, levelOf } from "@/components/forecast/palette";

const hours = (values: number[]) =>
  values.map((pm25, i) => ({
    time: `2026-11-28T${String(i).padStart(2, "0")}:00`,
    pm25,
    pm10: pm25 * 1.6,
  }));
/** Every number in a path string. */
const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?(e-?\d+)?/g) ?? []).map(Number);

describe("pairs", () => {
  it("returns consecutive pairs and nothing for fewer than two items", () => {
    expect(pairs([1, 2, 3])).toEqual([
      [1, 2],
      [2, 3],
    ]);
    expect(pairs([1])).toEqual([]);
  });
});

describe("monotonePath", () => {
  it("is a single move for one point and empty for none", () => {
    expect(monotonePath([{ x: 5, y: 7 }])).toBe("M5,7");
    expect(monotonePath([])).toBe("");
  });

  it("never overshoots: every control point stays within the data's range", () => {
    const pts = [0, 40, 38, 120, 90, 10].map((y, i) => ({ x: i * 10, y }));
    const ys = numbers(monotonePath(pts)).filter((_, i) => i % 2 === 1);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...ys)).toBeLessThanOrEqual(120);
  });

  it("is flat at a local peak, so the curve cannot invent a higher one", () => {
    const [, rise = "", fall = ""] = monotonePath([
      { x: 0, y: 10 },
      { x: 10, y: 50 },
      { x: 20, y: 10 },
    ]).split("C");
    // Each segment is "c1x,c1y c2x,c2y x,y": the control points either side of the peak sit at the peak's height.
    expect(numbers(rise)[3]).toBe(50);
    expect(numbers(fall)[1]).toBe(50);
  });
});

describe("chartScale", () => {
  it("maps zero to the plot floor and leaves headroom above the peak", () => {
    const s = chartScale(hours([20, 100, 60]));
    expect(s.yOf(0)).toBe(PLOT_H);
    expect(s.yOf(s.peak)).toBeGreaterThan(0);
    expect(s.xOf(0)).toBe(0);
    expect(s.xOf(2)).toBe(W);
  });

  it("centres a single hour", () => {
    expect(chartScale(hours([30])).xOf(0)).toBe(W / 2);
  });
});

describe("band colours", () => {
  it("paints each CPCB band its own glow, in order, only up to the chart's top", () => {
    const stops = bandStops(chartScale(hours([20, 40])).max);
    expect(stops[0]?.color).toBe(GLOW[0]);
    expect(stops.every((s) => s.offset >= 0 && s.offset <= 1)).toBe(true);
    expect(new Set(stops.map((s) => s.color)).size).toBeLessThan(GLOW.length);
  });

  it("clamps out-of-range levels and maps PM2.5 to CPCB bands", () => {
    expect(glowAt(-1)).toBe(GLOW[0]);
    expect(glowAt(99)).toBe(GLOW[5]);
    expect(levelOf(10)).toBe(0);
    expect(levelOf(300)).toBe(5);
  });

  it("hangs a curtain of light about every four hours of a day", () => {
    const day = hours(Array.from({ length: 24 }, (_, i) => 30 + i));
    expect(curtains(day, chartScale(day))).toHaveLength(6);
  });
});

describe("hover", () => {
  it("clamps the pointer to the plot and rounds to the nearest hour", () => {
    expect(indexAt(-50, { left: 0, width: 230 }, 24)).toBe(0);
    expect(indexAt(9999, { left: 0, width: 230 }, 24)).toBe(23);
    expect(indexAt(115, { left: 0, width: 230 }, 24)).toBe(12);
  });

  it("keeps three hours either side bright, and nothing when not hovering", () => {
    const s = chartScale(hours(Array.from({ length: 24 }, () => 50)));
    expect(focusRange(null, 24, s)).toEqual({ lo: 0, hi: 0 });
    expect(focusRange(0, 24, s)).toEqual({ lo: 0, hi: s.xOf(3) });
    expect(focusRange(23, 24, s)).toEqual({ lo: s.xOf(20), hi: W });
  });
});
