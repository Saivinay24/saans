/** The drawn layers of the forecast chart, back to front: sky light, the line, markers, hour labels. */
import { formatHour, hourOf, type HourlyPoint } from "@/lib/domain/windows";
import type { PointerEvent } from "react";
import { indexAt, PLOT_H, W, type ChartScale, type Curtain } from "./geometry";
import { glowFor } from "./palette";

const STARS = [
  { x: 0.08, y: 0.1, o: 0.55 },
  { x: 0.27, y: 0.2, o: 0.35 },
  { x: 0.46, y: 0.07, o: 0.5 },
  { x: 0.69, y: 0.17, o: 0.35 },
  { x: 0.93, y: 0.09, o: 0.55 },
];

/** Horizon glow, curtains of light, and stars that fade as smog rises (level 4 and up hides them). */
export function Sky({ uid, lights, level }: { readonly uid: string; readonly lights: readonly Curtain[]; readonly level: number }) {
  const starAlpha = Math.max(0, 1 - level / 4);
  return (
    <g className="sky" clipPath={`url(#${uid}-sky)`} mask={`url(#${uid}-top)`}>
      <rect width={W} height={PLOT_H} fill={`url(#${uid}-horizon)`} />
      {lights.map(({ i, x, y }) => (
        <ellipse key={i} cx={x} cy={y * 0.75} rx={W * 0.08} ry={PLOT_H * 0.95} fill={`url(#${uid}-c${i})`} />
      ))}
      {starAlpha > 0 && STARS.map((s) => <rect key={s.x} x={s.x * W} y={s.y * PLOT_H} width="3" height="3" fill="#e8fff6" opacity={s.o * starAlpha} />)}
    </g>
  );
}

/** The glowing data line, plus a brighter copy masked to the hovered stretch. */
export function Trace({ uid, line, focused }: { readonly uid: string; readonly line: string; readonly focused: boolean }) {
  return (
    <>
      <path
        className="trace"
        d={line}
        fill="none"
        stroke={`url(#${uid}-band)`}
        strokeWidth="2.25"
        strokeLinecap="round"
        filter={`url(#${uid}-glow)`}
        pathLength={1}
      />
      {focused && (
        <path
          d={line}
          fill="none"
          stroke={`url(#${uid}-band)`}
          strokeWidth="3"
          strokeLinecap="round"
          filter={`url(#${uid}-glow)`}
          mask={`url(#${uid}-focus)`}
        />
      )}
    </>
  );
}

interface MarkerProps {
  readonly scale: ChartScale;
  readonly index: number;
  readonly point: HourlyPoint;
}

/** The cleanest waking hour, shown while nothing is hovered. */
export function BestMarker({ scale, index, point }: MarkerProps) {
  const x = scale.xOf(index);
  const y = scale.yOf(point.pm25);
  return (
    <g className="best">
      <circle cx={x} cy={y} r="9" fill={glowFor(point.pm25)} opacity="0.25" />
      <circle cx={x} cy={y} r="4" fill="#e8fff6" />
    </g>
  );
}

/** Crosshair and dot on the hovered hour. */
export function Cursor({ uid, scale, index, point }: MarkerProps & { readonly uid: string }) {
  const x = scale.xOf(index);
  const y = scale.yOf(point.pm25);
  return (
    <g className="cursor">
      <rect x={x - 0.75} y="0" width="1.5" height={y} fill={`url(#${uid}-cross)`} />
      <circle cx={x} cy={y} r="10" fill={glowFor(point.pm25)} opacity="0.35" />
      <circle cx={x} cy={y} r="4.5" fill="#e8fff6" />
    </g>
  );
}

/** A label every six hours, kept inside the plot edges. */
export function HourAxis({ points, scale }: { readonly points: readonly HourlyPoint[]; readonly scale: ChartScale }) {
  return points.map((p, i) =>
    hourOf(p.time) % 6 === 0 ? (
      <text key={p.time} x={Math.min(Math.max(scale.xOf(i), 14), W - 14)} y={PLOT_H + 16} fontSize="11" textAnchor="middle" className="hour">
        {formatHour(hourOf(p.time)).replace(" ", "")}
      </text>
    ) : null,
  );
}

/** Invisible hit area over the plot: pointer position becomes the hovered hour, leaving clears it. */
export function Scrub({ count, onHover }: { readonly count: number; readonly onHover: (index: number | null) => void }) {
  const onMove = (e: PointerEvent<SVGRectElement>) => onHover(indexAt(e.clientX, e.currentTarget.getBoundingClientRect(), count));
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
