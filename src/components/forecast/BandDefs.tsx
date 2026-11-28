/** SVG definitions for the line and the sky: the sky clip, the per-band stroke gradient, sky light, glow. */
import { bandStops, type ChartScale, type Curtain } from "./geometry";

/** What the band definitions need: ids, the chart's scale, today's colour and the curtain list. */
export interface BandProps {
  readonly uid: string;
  readonly scale: ChartScale;
  readonly nowColor: string;
  readonly lights: readonly Curtain[];
}

/** Clip to the area under the line, and the stroke gradient that changes colour at each CPCB band edge. */
function LineDefs({ uid, scale }: Pick<BandProps, "uid" | "scale">) {
  return (
    <>
      <clipPath id={`${uid}-sky`}>
        <path d={scale.sky} />
      </clipPath>
      <linearGradient
        id={`${uid}-band`}
        gradientUnits="userSpaceOnUse"
        x1="0"
        y1={scale.yOf(0)}
        x2="0"
        y2={scale.yOf(scale.max)}
      >
        {bandStops(scale.max).map((s, i) => (
          <stop key={i} offset={s.offset} stopColor={s.color} />
        ))}
      </linearGradient>
    </>
  );
}

/** The horizon glow in today's colour and one radial light per curtain. */
function LightDefs({ uid, nowColor, lights }: Omit<BandProps, "scale">) {
  return (
    <>
      <radialGradient
        id={`${uid}-horizon`}
        cx="0.5"
        cy="1"
        r="0.75"
        gradientTransform="translate(0.5 1) scale(1 0.7) translate(-0.5 -1)"
      >
        <stop offset="0" stopColor={nowColor} stopOpacity="0.32" />
        <stop offset="1" stopColor={nowColor} stopOpacity="0" />
      </radialGradient>
      {lights.map(({ i, color }) => (
        <radialGradient key={i} id={`${uid}-c${i}`}>
          <stop offset="0" stopColor={color} stopOpacity="0.42" />
          <stop offset="0.5" stopColor={color} stopOpacity="0.16" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      ))}
    </>
  );
}

/** The soft glow under the line: a blur merged beneath the sharp stroke. */
function GlowFilter({ uid }: { readonly uid: string }) {
  return (
    <filter id={`${uid}-glow`} x="-10%" y="-40%" width="120%" height="180%">
      <feGaussianBlur stdDeviation="4" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  );
}

/** Clip to the sky, the per-band stroke gradient, the horizon and curtain light, and the line glow. */
export function BandDefs({ uid, scale, nowColor, lights }: BandProps) {
  return (
    <>
      <LineDefs uid={uid} scale={scale} />
      <LightDefs uid={uid} nowColor={nowColor} lights={lights} />
      <GlowFilter uid={uid} />
    </>
  );
}
