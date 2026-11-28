/** SVG definitions for hover and depth: the bright hovered stretch, the sky's fade to the top, the crosshair. */
import { PLOT_H, W } from "./geometry";

/** The hovered stretch, from `lo` to `hi` in chart units. */
export interface FocusProps {
  readonly uid: string;
  readonly lo: number;
  readonly hi: number;
}

/** A horizontal gradient over the hovered stretch, used as the mask for the brighter line copy. */
function HoverMask({ uid, lo, hi }: FocusProps) {
  return (
    <>
      <linearGradient
        id={`${uid}-span`}
        gradientUnits="userSpaceOnUse"
        x1={lo}
        x2={hi}
        y1="0"
        y2="0"
      >
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.3" stopColor="#fff" stopOpacity="1" />
        <stop offset="0.7" stopColor="#fff" stopOpacity="1" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <mask id={`${uid}-focus`}>
        <rect
          x={lo}
          y="0"
          width={Math.max(hi - lo, 1)}
          height={PLOT_H}
          fill={`url(#${uid}-span)`}
        />
      </mask>
    </>
  );
}

/** Fades the sky out toward the top of the plot. */
function SkyFade({ uid }: { readonly uid: string }) {
  return (
    <>
      <linearGradient id={`${uid}-fade`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.4" stopColor="#fff" stopOpacity="1" />
      </linearGradient>
      <mask id={`${uid}-top`} maskContentUnits="userSpaceOnUse">
        <rect width={W} height={PLOT_H} fill={`url(#${uid}-fade)`} />
      </mask>
    </>
  );
}

/** Masks that keep the hovered stretch bright, fade the sky toward the top, and draw the crosshair. */
export function FocusDefs({ uid, lo, hi }: FocusProps) {
  return (
    <>
      <HoverMask uid={uid} lo={lo} hi={hi} />
      <SkyFade uid={uid} />
      <linearGradient id={`${uid}-cross`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e8fff6" stopOpacity="0" />
        <stop offset="1" stopColor="#e8fff6" stopOpacity="0.85" />
      </linearGradient>
    </>
  );
}
