"use client";

/**
 * Next-24-hour PM2.5 as a glowing line on a dark sky. The line and the light rising from it take the
 * CPCB band colour of each hour; the cleanest waking hour carries a marker; hover reads any hour.
 * Screen readers get a summary label plus the full data table.
 */
import { useId, useState, type PointerEvent } from "react";
import { formatHour, hourOf, type HourlyPoint } from "@/lib/domain/windows";
import { BandDefs, FocusDefs } from "./ChartDefs";
import { BestMarker, Cursor, HourAxis, Sky, Trace } from "./ChartLayers";
import { ForecastTable } from "./ForecastTable";
import { chartScale, curtains, focusRange, indexAt, LABEL_H, PLOT_H, W, type ChartScale } from "./geometry";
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

export function ForecastChart({ points, bestStart, level = 0 }: Props) {
  const uid = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);
  const [now] = points;
  if (!now) return null;

  const scale = chartScale(points);
  const lights = curtains(points, scale);
  const { lo, hi } = focusRange(hover, points.length, scale);
  const at = (index: number) => {
    const point = points[index];
    return point && { index, point, x: scale.xOf(index) };
  };
  const best = at(points.findIndex((p) => p.time === bestStart));
  const hovered = hover === null ? undefined : at(hover);
  const onMove = (e: PointerEvent<SVGRectElement>) => setHover(indexAt(e.clientX, e.currentTarget.getBoundingClientRect(), points.length));

  return (
    <figure className="forecast">
      <figcaption>Next 24 hours, PM2.5 (µg/m³)</figcaption>
      <div className="forecast-stage">
        <svg viewBox={`0 0 ${W} ${PLOT_H + LABEL_H}`} role="img" aria-label={summarize(points, scale, best?.point)} preserveAspectRatio="none" data-hovering={hover !== null}>
          <defs>
            <BandDefs uid={uid} scale={scale} nowColor={glowFor(now.pm25)} lights={lights} />
            <FocusDefs uid={uid} lo={lo} hi={hi} />
          </defs>
          <Sky uid={uid} lights={lights} level={level} />
          <Trace uid={uid} line={scale.line} focused={hover !== null} />
          {best && !hovered && <BestMarker scale={scale} {...best} />}
          {hovered && <Cursor uid={uid} scale={scale} {...hovered} />}
          <HourAxis points={points} scale={scale} />
          <rect className="scrub" x="0" y="0" width={W} height={PLOT_H} fill="transparent" onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)} />
        </svg>
        <Readout hovered={hovered} best={best} />
      </div>
      <ForecastTable points={points} />
    </figure>
  );
}
