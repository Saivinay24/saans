/** The chart's foreground: the glowing line, the cleanest-hour marker, and the hover crosshair. */
import type { HourlyPoint } from "@/lib/domain/windows";
import type { ChartScale } from "./geometry";
import { glowFor } from "./palette";

interface TraceProps {
  readonly uid: string;
  readonly line: string;
  readonly focused: boolean;
}

/** The glowing data line, plus a brighter copy masked to the hovered stretch. */
export function Trace({ uid, line, focused }: TraceProps) {
  const stroke = {
    d: line,
    fill: "none",
    stroke: `url(#${uid}-band)`,
    strokeLinecap: "round" as const,
  };
  return (
    <>
      <path
        className="trace"
        {...stroke}
        strokeWidth="2.25"
        filter={`url(#${uid}-glow)`}
        pathLength={1}
      />
      {focused && (
        <path
          {...stroke}
          strokeWidth="3"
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
