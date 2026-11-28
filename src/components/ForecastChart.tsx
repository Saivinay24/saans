"use client";

import { useId, useState, type PointerEvent } from "react";
import { categoryFor, subIndex } from "@/lib/domain/aqi";
import { PM25_BREAKPOINTS } from "@/lib/constants";
import { formatHour, hourOf, type HourlyPoint } from "@/lib/domain/windows";

interface Props {
  readonly points: readonly HourlyPoint[];
  readonly bestStart: string | null;
  /** Today's CPCB band level. Smog hides the stars: they fade as the level rises. */
  readonly level?: number;
}

/**
 * Luminous versions of the six CPCB band colours for the dark air card (index = band level).
 * Same hues as the official scale, lifted so a glowing line stays visible on near-black.
 */
export const GLOW = ["#2ee68a", "#b6f06a", "#ffd84a", "#ffa53a", "#ff4d5a", "#e0457f"] as const;

const W = 600;
const PLOT_H = 170;
const LABEL_H = 22;
/** Headroom above the peak so the glow has open sky to rise into. */
const HEADROOM = 1.8;
/** Points either side of the cursor that stay bright while the rest of the line dims. */
const SPAN = 3;

const STARS = [
  { x: 0.08, y: 0.1, o: 0.55 },
  { x: 0.27, y: 0.2, o: 0.35 },
  { x: 0.46, y: 0.07, o: 0.5 },
  { x: 0.69, y: 0.17, o: 0.35 },
  { x: 0.93, y: 0.09, o: 0.55 },
];

const levelOf = (pm25: number) => categoryFor(subIndex(pm25, PM25_BREAKPOINTS)).level;

/**
 * Ref that pins a readout above chart x. Set through CSSOM, which the strict style CSP allows
 * (a style attribute would need 'unsafe-inline').
 */
const pinAt = (x: number) => (el: HTMLElement | null) => {
  el?.style.setProperty("--x", `${(x / W) * 100}%`);
};

/** Monotone cubic (Fritsch-Carlson): smooth, never overshoots, so the curve never invents a peak. */
function monotonePath(xs: readonly number[], ys: readonly number[]): string {
  const n = xs.length;
  if (n === 1) return `M${xs[0]},${ys[0]}`;
  const dx = xs.slice(1).map((x, i) => x - xs[i]!);
  const slope = ys.slice(1).map((y, i) => (y - ys[i]!) / dx[i]!);
  const t = xs.map((_, i) => {
    if (i === 0) return slope[0]!;
    if (i === n - 1) return slope[n - 2]!;
    const a = slope[i - 1]!;
    const b = slope[i]!;
    return a * b <= 0 ? 0 : (3 * (dx[i - 1]! + dx[i]!)) / ((2 * dx[i]! + dx[i - 1]!) / a + (dx[i]! + 2 * dx[i - 1]!) / b);
  });
  let d = `M${xs[0]},${ys[0]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i]! / 3;
    d += ` C${xs[i]! + h},${ys[i]! + h * t[i]!} ${xs[i + 1]! - h},${ys[i + 1]! - h * t[i + 1]!} ${xs[i + 1]},${ys[i + 1]}`;
  }
  return d;
}

/**
 * Next-24-hour PM2.5 as a glowing line on a dark sky. The line and the light rising from it take the
 * CPCB band colour of each hour; the cleanest waking hour carries a marker; hover reads any hour.
 * Screen readers get a summary label plus the full data table.
 */
export function ForecastChart({ points, bestStart, level = 0 }: Props) {
  const uid = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);
  if (points.length === 0) return null;

  const values = points.map((p) => p.pm25);
  const peak = Math.max(...values, 1);
  const max = peak * HEADROOM;
  const xOf = (i: number) => (points.length === 1 ? W / 2 : (i / (points.length - 1)) * W);
  const yOf = (v: number) => PLOT_H - (v / max) * PLOT_H;
  const xs = points.map((_, i) => xOf(i));
  const ys = values.map(yOf);
  const line = monotonePath(xs, ys);
  const sky = `${line} L${W},0 L0,0 Z`;

  // Stroke gradient in data space: each CPCB band's concentration range paints its own colour.
  const bandStops = PM25_BREAKPOINTS.flatMap((b, i) => {
    const lo = Math.min(b.concLow / max, 1);
    const hi = Math.min(b.concHigh / max, 1);
    return lo >= 1 ? [] : [{ offset: lo, color: GLOW[i]! }, { offset: hi, color: GLOW[i]! }];
  });

  // One curtain of light every few hours, coloured by that hour's band.
  const curtainEvery = Math.max(1, Math.round(points.length / 6));
  const curtains = points
    .map((p, i) => ({ i, color: GLOW[levelOf(p.pm25)]! }))
    .filter(({ i }) => i % curtainEvery === Math.floor(curtainEvery / 2));
  const nowColor = GLOW[levelOf(values[0]!)]!;
  const starAlpha = Math.max(0, 1 - level / 4);

  const bestIndex = points.findIndex((p) => p.time === bestStart);
  const best = bestIndex >= 0 ? points[bestIndex] : undefined;
  const summary = `PM2.5 forecast for the next ${points.length} hours, from ${Math.round(Math.min(...values))} to ${Math.round(peak)} micrograms per cubic metre.${best ? ` Cleanest waking hour: ${formatHour(hourOf(best.time))}.` : ""}`;

  const onMove = (e: PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(Math.max((e.clientX - box.left) / box.width, 0), 1);
    setHover(Math.round(ratio * (points.length - 1)));
  };
  const hovered = hover !== null ? points[hover] : undefined;
  const lo = hover !== null ? xOf(Math.max(0, hover - SPAN)) : 0;
  const hi = hover !== null ? xOf(Math.min(points.length - 1, hover + SPAN)) : 0;

  return (
    <figure className="forecast">
      <figcaption>Next 24 hours, PM2.5 (µg/m³)</figcaption>
      <div className="forecast-stage">
        <svg viewBox={`0 0 ${W} ${PLOT_H + LABEL_H}`} role="img" aria-label={summary} preserveAspectRatio="none" data-hovering={hover !== null}>
          <defs>
            <clipPath id={`${uid}-sky`}>
              <path d={sky} />
            </clipPath>
            <linearGradient id={`${uid}-band`} gradientUnits="userSpaceOnUse" x1="0" y1={yOf(0)} x2="0" y2={yOf(max)}>
              {bandStops.map((s, i) => (
                <stop key={i} offset={s.offset} stopColor={s.color} />
              ))}
            </linearGradient>
            <radialGradient id={`${uid}-horizon`} cx="0.5" cy="1" r="0.75" gradientTransform="translate(0.5 1) scale(1 0.7) translate(-0.5 -1)">
              <stop offset="0" stopColor={nowColor} stopOpacity="0.32" />
              <stop offset="1" stopColor={nowColor} stopOpacity="0" />
            </radialGradient>
            {curtains.map(({ i, color }) => (
              <radialGradient key={i} id={`${uid}-c${i}`}>
                <stop offset="0" stopColor={color} stopOpacity="0.42" />
                <stop offset="0.5" stopColor={color} stopOpacity="0.16" />
                <stop offset="1" stopColor={color} stopOpacity="0" />
              </radialGradient>
            ))}
            <filter id={`${uid}-glow`} x="-10%" y="-40%" width="120%" height="180%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id={`${uid}-span`} gradientUnits="userSpaceOnUse" x1={lo} x2={hi} y1="0" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.3" stopColor="#fff" stopOpacity="1" />
              <stop offset="0.7" stopColor="#fff" stopOpacity="1" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <mask id={`${uid}-focus`}>
              <rect x={lo} y="0" width={Math.max(hi - lo, 1)} height={PLOT_H} fill={`url(#${uid}-span)`} />
            </mask>
            <linearGradient id={`${uid}-fade`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.4" stopColor="#fff" stopOpacity="1" />
            </linearGradient>
            <mask id={`${uid}-top`} maskContentUnits="userSpaceOnUse">
              <rect width={W} height={PLOT_H} fill={`url(#${uid}-fade)`} />
            </mask>
            <linearGradient id={`${uid}-cross`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#e8fff6" stopOpacity="0" />
              <stop offset="1" stopColor="#e8fff6" stopOpacity="0.85" />
            </linearGradient>
          </defs>

          <g className="sky" clipPath={`url(#${uid}-sky)`} mask={`url(#${uid}-top)`}>
            <rect width={W} height={PLOT_H} fill={`url(#${uid}-horizon)`} />
            {curtains.map(({ i }) => (
              <ellipse key={i} cx={xOf(i)} cy={ys[i]! * 0.75} rx={W * 0.08} ry={PLOT_H * 0.95} fill={`url(#${uid}-c${i})`} />
            ))}
            {starAlpha > 0 &&
              STARS.map((s) => <rect key={s.x} x={s.x * W} y={s.y * PLOT_H} width="3" height="3" fill="#e8fff6" opacity={s.o * starAlpha} />)}
          </g>

          <path className="trace" d={line} fill="none" stroke={`url(#${uid}-band)`} strokeWidth="2.25" strokeLinecap="round" filter={`url(#${uid}-glow)`} pathLength={1} />
          {hover !== null && (
            <path d={line} fill="none" stroke={`url(#${uid}-band)`} strokeWidth="3" strokeLinecap="round" filter={`url(#${uid}-glow)`} mask={`url(#${uid}-focus)`} />
          )}

          {best && hover === null && (
            <g className="best">
              <circle cx={xOf(bestIndex)} cy={ys[bestIndex]} r="9" fill={GLOW[levelOf(best.pm25)]} opacity="0.25" />
              <circle cx={xOf(bestIndex)} cy={ys[bestIndex]} r="4" fill="#e8fff6" />
            </g>
          )}

          {hovered && hover !== null && (
            <g className="cursor">
              <rect x={xOf(hover) - 0.75} y="0" width="1.5" height={ys[hover]} fill={`url(#${uid}-cross)`} />
              <circle cx={xOf(hover)} cy={ys[hover]} r="10" fill={GLOW[levelOf(hovered.pm25)]} opacity="0.35" />
              <circle cx={xOf(hover)} cy={ys[hover]} r="4.5" fill="#e8fff6" />
            </g>
          )}

          {points.map((p, i) =>
            hourOf(p.time) % 6 === 0 ? (
              <text key={p.time} x={Math.min(Math.max(xOf(i), 14), W - 14)} y={PLOT_H + 16} fontSize="11" textAnchor="middle" className="hour">
                {formatHour(hourOf(p.time)).replace(" ", "")}
              </text>
            ) : null,
          )}

          <rect className="scrub" x="0" y="0" width={W} height={PLOT_H} fill="transparent" onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)} />
        </svg>

        {hovered && hover !== null ? (
          <p className="readout" ref={pinAt(xOf(hover))} aria-hidden="true">
            <strong>{Math.round(hovered.pm25)}</strong> µg/m³ at {formatHour(hourOf(hovered.time))}
            <span data-level={levelOf(hovered.pm25)}> {categoryFor(subIndex(hovered.pm25, PM25_BREAKPOINTS)).label}</span>
          </p>
        ) : (
          best && (
            <p className="readout best-label" ref={pinAt(xOf(bestIndex))} aria-hidden="true">
              Cleanest {formatHour(hourOf(best.time))}
            </p>
          )
        )}
      </div>
      <table className="visually-hidden">
        <caption>Hourly PM2.5 forecast</caption>
        <thead>
          <tr>
            <th scope="col">Hour</th>
            <th scope="col">PM2.5 µg/m³</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.time}>
              <td>{formatHour(hourOf(p.time))}</td>
              <td>{Math.round(p.pm25)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
