/** SVG definitions for the forecast chart: band gradient, sky light, glow, and the hover focus masks. */
import { bandStops, PLOT_H, W, type ChartScale, type Curtain } from "./geometry";

interface BandProps {
  readonly uid: string;
  readonly scale: ChartScale;
  readonly nowColor: string;
  readonly lights: readonly Curtain[];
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
      <clipPath id={`${uid}-sky`}>
        <path d={scale.sky} />
      </clipPath>
      <linearGradient id={`${uid}-band`} gradientUnits="userSpaceOnUse" x1="0" y1={scale.yOf(0)} x2="0" y2={scale.yOf(scale.max)}>
        {bandStops(scale.max).map((s, i) => (
          <stop key={i} offset={s.offset} stopColor={s.color} />
        ))}
      </linearGradient>
      <radialGradient id={`${uid}-horizon`} cx="0.5" cy="1" r="0.75" gradientTransform="translate(0.5 1) scale(1 0.7) translate(-0.5 -1)">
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
      <GlowFilter uid={uid} />
    </>
  );
}

/** Masks that keep the hovered stretch bright, fade the sky toward the top, and draw the crosshair. */
export function FocusDefs({ uid, lo, hi }: { readonly uid: string; readonly lo: number; readonly hi: number }) {
  return (
    <>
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
    </>
  );
}

/** All definitions the chart layers reference, in one <defs>. */
export function ChartDefs({ lo, hi, ...band }: BandProps & { readonly lo: number; readonly hi: number }) {
  return (
    <defs>
      <BandDefs {...band} />
      <FocusDefs uid={band.uid} lo={lo} hi={hi} />
    </defs>
  );
}
