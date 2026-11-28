"use client";

/**
 * Next-24-hour PM2.5 as a glowing line on a dark sky. The line and the light rising from it take the
 * CPCB band colour of each hour; the cleanest waking hour carries a marker; hover reads any hour.
 * Screen readers get a summary label plus the full data table.
 */
import { useId, useState } from "react";
import { formatHour, hourOf, type HourlyPoint } from "@/lib/domain/windows";
import { ChartDefs } from "./ChartDefs";
import { BestMarker, Cursor, HourAxis, Scrub, Sky, Trace } from "./ChartLayers";
import { ForecastTable } from "./ForecastTable";
import { chartScale, curtains, focusRange, LABEL_H, markerAt, PLOT_H, W, type ChartScale } from "./geometry";
import { glowFor } from "./palette";
import { Readout } from "./Readout";

interface Props {
  readonly points: readonly HourlyPoint[];
  readonly bestStart: string | null;
  /** Today's CPCB band level. Smog hides the stars: they fade as the level rises. */
  readonly level?: number;
}

/** What screen readers hear for the chart: the range and the cleanest hour. */
function summarize(points: readonly HourlyPoint[], scale: ChartScale, best: HourlyPoint | undefined): string {
  const range = `from ${Math.round(Math.min(...scale.values))} to ${Math.round(scale.peak)} micrograms per cubic metre.`;
  const cleanest = best ? ` Cleanest waking hour: ${formatHour(hourOf(best.time))}.` : "";
  return `PM2.5 forecast for the next ${points.length} hours, ${range}${cleanest}`;
}

/** Everything the chart draws (and the label screen readers hear), derived from the points, the cleanest hour and the hovered index. */
function chartModel(points: readonly HourlyPoint[], bestStart: string | null, hover: number | null) {
  const scale = chartScale(points);
  const { lo, hi } = focusRange(hover, points.length, scale);
  const best = markerAt(
    points,
    scale,
    points.findIndex((p) => p.time === bestStart),
  );
  const hovered = hover === null ? undefined : markerAt(points, scale, hover);
  return { scale, lights: curtains(points, scale), lo, hi, best, hovered, label: summarize(points, scale, best?.point) };
}

/** The forecast figure: the night-sky chart, a readout for the hovered or cleanest hour, and the data table. */
export function ForecastChart({ points, bestStart, level = 0 }: Props) {
  const uid = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);
  const [now] = points;
  if (!now) return null;

  const { scale, lights, lo, hi, best, hovered, label } = chartModel(points, bestStart, hover);

  return (
    <figure className="forecast">
      <figcaption>Next 24 hours, PM2.5 (µg/m³)</figcaption>
      <div className="forecast-stage">
        <svg viewBox={`0 0 ${W} ${PLOT_H + LABEL_H}`} role="img" aria-label={label} preserveAspectRatio="none" data-hovering={hover !== null}>
          <ChartDefs uid={uid} scale={scale} nowColor={glowFor(now.pm25)} lights={lights} lo={lo} hi={hi} />
          <Sky uid={uid} lights={lights} level={level} />
          <Trace uid={uid} line={scale.line} focused={hover !== null} />
          {best && !hovered && <BestMarker scale={scale} {...best} />}
          {hovered && <Cursor uid={uid} scale={scale} {...hovered} />}
          <HourAxis points={points} scale={scale} />
          <Scrub count={points.length} onHover={setHover} />
        </svg>
        <Readout hovered={hovered} best={best} />
      </div>
      <ForecastTable points={points} />
    </figure>
  );
}
