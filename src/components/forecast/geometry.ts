/**
 * Pure geometry for the forecast chart, in SVG user units (viewBox 0 0 W PLOT_H + LABEL_H).
 * No React here, so every number the chart draws can be unit tested.
 */
import { PM25_BREAKPOINTS } from "@/lib/constants";
import type { HourlyPoint } from "@/lib/domain/windows";
import { glowAt, glowFor } from "./palette";

export const W = 600;
export const PLOT_H = 170;
export const LABEL_H = 22;
/** Headroom above the peak so the glow has open sky to rise into. */
const HEADROOM = 1.8;
/** Points either side of the cursor that stay bright while the rest of the line dims. */
const SPAN = 3;

interface Point {
  readonly x: number;
  readonly y: number;
}

/** Consecutive pairs: [a, b, c] gives [[a, b], [b, c]]. */
export function pairs<T>(items: readonly T[]): Array<readonly [T, T]> {
  const out: Array<readonly [T, T]> = [];
  let prev: { readonly value: T } | null = null;
  for (const value of items) {
    if (prev) out.push([prev.value, value]);
    prev = { value };
  }
  return out;
}

/** Fritsch-Carlson tangents: zero at a local extreme, so the curve never overshoots the data. */
function tangents(
  segments: ReadonlyArray<{ readonly dx: number; readonly slope: number }>,
): number[] {
  const first = segments[0];
  const last = segments[segments.length - 1];
  if (!first || !last) return [];
  const inner = pairs(segments).map(([l, r]) =>
    l.slope * r.slope <= 0
      ? 0
      : (3 * (l.dx + r.dx)) / ((2 * r.dx + l.dx) / l.slope + (r.dx + 2 * l.dx) / r.slope),
  );
  return [first.slope, ...inner, last.slope];
}

/** Monotone cubic path through the points: smooth, and never invents a peak the data does not have. */
export function monotonePath(points: readonly Point[]): string {
  const [start] = points;
  if (!start) return "";
  const segments = pairs(points).map(([a, b]) => ({
    a,
    b,
    dx: b.x - a.x,
    slope: (b.y - a.y) / (b.x - a.x),
  }));
  const t = tangents(segments);
  const curves = segments.map(({ a, b, dx }, i) => {
    const h = dx / 3;
    return ` C${a.x + h},${a.y + h * (t[i] ?? 0)} ${b.x - h},${b.y - h * (t[i + 1] ?? 0)} ${b.x},${b.y}`;
  });
  return `M${start.x},${start.y}${curves.join("")}`;
}

/** Scales, the data line and the sky above it for one forecast. */
export function chartScale(points: readonly HourlyPoint[]) {
  const values = points.map((p) => p.pm25);
  const peak = Math.max(...values, 1);
  const max = peak * HEADROOM;
  const xOf = (i: number) => (points.length === 1 ? W / 2 : (i / (points.length - 1)) * W);
  const yOf = (v: number) => PLOT_H - (v / max) * PLOT_H;
  const line = monotonePath(values.map((v, i) => ({ x: xOf(i), y: yOf(v) })));
  return { values, peak, max, xOf, yOf, line, sky: `${line} L${W},0 L0,0 Z` };
}
export type ChartScale = ReturnType<typeof chartScale>;

/** Stroke gradient stops in data space: each CPCB band's concentration range paints its own colour. */
export function bandStops(max: number): Array<{ offset: number; color: string }> {
  return PM25_BREAKPOINTS.flatMap((b, i) => {
    const lo = Math.min(b.concLow / max, 1);
    const hi = Math.min(b.concHigh / max, 1);
    return lo >= 1
      ? []
      : [
          { offset: lo, color: glowAt(i) },
          { offset: hi, color: glowAt(i) },
        ];
  });
}

/** One curtain of light every few hours, coloured by that hour's band. */
export function curtains(points: readonly HourlyPoint[], scale: ChartScale) {
  const every = Math.max(1, Math.round(points.length / 6));
  return points
    .map((p, i) => ({ i, x: scale.xOf(i), y: scale.yOf(p.pm25), color: glowFor(p.pm25) }))
    .filter(({ i }) => i % every === Math.floor(every / 2));
}
export type Curtain = ReturnType<typeof curtains>[number];

/** The x range kept bright around the hovered hour (0..0 when nothing is hovered). */
export function focusRange(
  hover: number | null,
  count: number,
  scale: ChartScale,
): { lo: number; hi: number } {
  if (hover === null) return { lo: 0, hi: 0 };
  return {
    lo: scale.xOf(Math.max(0, hover - SPAN)),
    hi: scale.xOf(Math.min(count - 1, hover + SPAN)),
  };
}

/** Hover index for a pointer at clientX over a box. */
export function indexAt(
  clientX: number,
  box: { left: number; width: number },
  count: number,
): number {
  const ratio = Math.min(Math.max((clientX - box.left) / box.width, 0), 1);
  return Math.round(ratio * (count - 1));
}

/** The hour at an index with its x position, or undefined when the index is outside the forecast. */
export function markerAt(points: readonly HourlyPoint[], scale: ChartScale, index: number) {
  const point = points[index];
  return point && { index, point, x: scale.xOf(index) };
}
