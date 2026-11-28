/** The chart's hour labels and its invisible hover surface. */
import type { PointerEvent } from "react";
import { formatHour, hourOf, type HourlyPoint } from "@/lib/domain/windows";
import { indexAt, PLOT_H, W, type ChartScale } from "./geometry";

interface AxisProps {
  readonly points: readonly HourlyPoint[];
  readonly scale: ChartScale;
}

/** A label every six hours, kept inside the plot edges. */
export function HourAxis({ points, scale }: AxisProps) {
  return points.map((p, i) =>
    hourOf(p.time) % 6 === 0 ? (
      <text
        key={p.time}
        x={Math.min(Math.max(scale.xOf(i), 14), W - 14)}
        y={PLOT_H + 16}
        fontSize="11"
        textAnchor="middle"
        className="hour"
      >
        {formatHour(hourOf(p.time)).replace(" ", "")}
      </text>
    ) : null,
  );
}

interface ScrubProps {
  readonly count: number;
  readonly onHover: (index: number | null) => void;
}

/** Invisible hit area over the plot: pointer position becomes the hovered hour, leaving clears it. */
export function Scrub({ count, onHover }: ScrubProps) {
  const onMove = (e: PointerEvent<SVGRectElement>) =>
    onHover(indexAt(e.clientX, e.currentTarget.getBoundingClientRect(), count));
  return (
    <rect
      className="scrub"
      x="0"
      y="0"
      width={W}
      height={PLOT_H}
      fill="transparent"
      onPointerMove={onMove}
      onPointerDown={onMove}
      onPointerLeave={() => onHover(null)}
    />
  );
}
