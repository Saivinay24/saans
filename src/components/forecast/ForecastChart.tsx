"use client";

/**
 * Next-24-hour PM2.5 as a glowing line on a dark sky. The line and the light rising from it take the
 * CPCB band colour of each hour; the cleanest waking hour carries a marker; hover reads any hour.
 * Screen readers get a summary label plus the full data table.
 */
import { useId, useState } from "react";
import type { HourlyPoint } from "@/lib/domain/windows";
import { ChartDefs } from "./ChartDefs";
import { HourAxis, Scrub } from "./ChartAxis";
import { BestMarker, Cursor, Trace } from "./ChartLayers";
import { Sky } from "./SkyLayer";
import { ForecastTable } from "./ForecastTable";
import { chartModel, type ChartModel } from "./chartModel";
import { LABEL_H, PLOT_H, W } from "./geometry";
import { Readout } from "./Readout";

interface Props {
  readonly points: readonly HourlyPoint[];
  readonly bestStart: string | null;
  /** Today's CPCB band level. Smog hides the stars: they fade as the level rises. */
  readonly level?: number;
}

interface SvgProps {
  readonly uid: string;
  readonly points: readonly HourlyPoint[];
  readonly model: ChartModel;
  readonly level: number;
  readonly hover: number | null;
  readonly onHover: (index: number | null) => void;
}

/** The chart itself, back to front: definitions, sky, line, the marker or crosshair, labels, hover surface. */
function ChartSvg({ uid, points, model, level, hover, onHover }: SvgProps) {
  const { scale, lights, lo, hi, best, hovered, label, nowColor } = model;
  return (
    <svg
      viewBox={`0 0 ${W} ${PLOT_H + LABEL_H}`}
      role="img"
      aria-label={label}
      preserveAspectRatio="none"
      data-hovering={hover !== null}
    >
      <ChartDefs uid={uid} scale={scale} nowColor={nowColor} lights={lights} lo={lo} hi={hi} />
      <Sky uid={uid} lights={lights} level={level} />
      <Trace uid={uid} line={scale.line} focused={hover !== null} />
      {best && !hovered && <BestMarker scale={scale} {...best} />}
      {hovered && <Cursor uid={uid} scale={scale} {...hovered} />}
      <HourAxis points={points} scale={scale} />
      <Scrub count={points.length} onHover={onHover} />
    </svg>
  );
}

/** The forecast figure: the night-sky chart, a readout for the hovered or cleanest hour, and the data table. */
export function ForecastChart({ points, bestStart, level = 0 }: Props) {
  const uid = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);
  if (points.length === 0) return null;
  const model = chartModel(points, bestStart, hover);
  return (
    <figure className="forecast">
      <figcaption>Next 24 hours, PM2.5 (µg/m³)</figcaption>
      <div className="forecast-stage">
        <ChartSvg
          uid={uid}
          points={points}
          model={model}
          level={level}
          hover={hover}
          onHover={setHover}
        />
        <Readout hovered={model.hovered} best={model.best} />
      </div>
      <ForecastTable points={points} />
    </figure>
  );
}
