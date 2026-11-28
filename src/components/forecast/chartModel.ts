/** The forecast chart's model: scales, light curtains, the hover range, markers and the spoken summary, all pure. */
import { formatHour, hourOf, type HourlyPoint } from "@/lib/domain/windows";
import { chartScale, curtains, focusRange, markerAt, type ChartScale } from "./geometry";
import { glowFor } from "./palette";

/** What screen readers hear for the chart: the range and the cleanest hour. */
function summarize(
  points: readonly HourlyPoint[],
  scale: ChartScale,
  best: HourlyPoint | undefined,
): string {
  const range = `from ${Math.round(Math.min(...scale.values))} to ${Math.round(scale.peak)} micrograms per cubic metre.`;
  const cleanest = best ? ` Cleanest waking hour: ${formatHour(hourOf(best.time))}.` : "";
  return `PM2.5 forecast for the next ${points.length} hours, ${range}${cleanest}`;
}

/**
 * Everything the chart draws, and the label screen readers hear, derived from the points, the cleanest
 * hour and the hovered index. Call only with at least one point.
 */
export function chartModel(
  points: readonly HourlyPoint[],
  bestStart: string | null,
  hover: number | null,
) {
  const scale = chartScale(points);
  const { lo, hi } = focusRange(hover, points.length, scale);
  const best = markerAt(
    points,
    scale,
    points.findIndex((p) => p.time === bestStart),
  );
  const hovered = hover === null ? undefined : markerAt(points, scale, hover);
  return {
    scale,
    lights: curtains(points, scale),
    lo,
    hi,
    best,
    hovered,
    label: summarize(points, scale, best?.point),
    nowColor: glowFor(points[0]?.pm25 ?? 0),
  };
}

/** What `chartModel` returns: the chart's geometry, markers, spoken label and today's glow colour. */
export type ChartModel = ReturnType<typeof chartModel>;
