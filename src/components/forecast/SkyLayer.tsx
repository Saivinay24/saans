/** The chart's sky: horizon glow, a curtain of light above each band change, and stars that smog hides. */
import { PLOT_H, W, type Curtain } from "./geometry";

const STARS = [
  { x: 0.08, y: 0.1, o: 0.55 },
  { x: 0.27, y: 0.2, o: 0.35 },
  { x: 0.46, y: 0.07, o: 0.5 },
  { x: 0.69, y: 0.17, o: 0.35 },
  { x: 0.93, y: 0.09, o: 0.55 },
];

interface SkyProps {
  readonly uid: string;
  readonly lights: readonly Curtain[];
  /** Today's CPCB band level: stars fade as it rises and are gone from level 4. */
  readonly level: number;
}

/** One tall ellipse of band-coloured light per curtain. */
function Curtains({ uid, lights }: Omit<SkyProps, "level">) {
  return lights.map(({ i, x, y }) => (
    <ellipse
      key={i}
      cx={x}
      cy={y * 0.75}
      rx={W * 0.08}
      ry={PLOT_H * 0.95}
      fill={`url(#${uid}-c${i})`}
    />
  ));
}

/** Five fixed stars at the given opacity. */
function Stars({ alpha }: { readonly alpha: number }) {
  return STARS.map((s) => (
    <rect
      key={s.x}
      x={s.x * W}
      y={s.y * PLOT_H}
      width="3"
      height="3"
      fill="#e8fff6"
      opacity={s.o * alpha}
    />
  ));
}

/** Horizon glow, curtains of light, and stars that fade as smog rises (level 4 and up hides them). */
export function Sky({ uid, lights, level }: SkyProps) {
  const starAlpha = Math.max(0, 1 - level / 4);
  return (
    <g className="sky" clipPath={`url(#${uid}-sky)`} mask={`url(#${uid}-top)`}>
      <rect width={W} height={PLOT_H} fill={`url(#${uid}-horizon)`} />
      <Curtains uid={uid} lights={lights} />
      {starAlpha > 0 && <Stars alpha={starAlpha} />}
    </g>
  );
}
