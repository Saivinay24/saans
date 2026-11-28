/** Background atmosphere: band-coloured haze and a breathing character that masks up from Poor. */
import { POOR_LEVEL } from "@/lib/domain/recommendations";

/**
 * Ambient air behind the whole page, driven by today's CPCB band.
 * A quiet figure breathes deeply when the air is clean and wears an N95 from Poor upward (the same
 * threshold as the plan's mask advice); a brown-grey haze thickens over it with every band.
 * Purely decorative: hidden from assistive tech, ignores pointer events, still under reduced motion.
 */

/**
 * Haze opacity per CPCB band level (0 Good ... 5 Severe). Applied by styles/tokens.css; tests keep the two equal.
 * Coloured in the CPCB band (green to maroon) so the air itself says how dangerous it is. Once a plan is on
 * screen every piece of text sits on a solid card, so the haze never carries text.
 */
export const SMOG_DENSITY = [0.3, 0.38, 0.48, 0.6, 0.7, 0.8] as const;

interface Props {
  /** CPCB band level, or null before any plan exists (clear air, figure breathing). */
  readonly level: number | null;
}

export function smogDensity(level: number | null): number {
  if (level === null) return 0;
  return SMOG_DENSITY[Math.min(Math.max(Math.round(level), 0), SMOG_DENSITY.length - 1)] ?? 0;
}

/** True when the figure should wear a mask: the same line at which the plan advises an N95. */
export function wearsMask(level: number | null): boolean {
  return level !== null && level >= POOR_LEVEL;
}

/** Shoulders in two blues, the collar bands and the neck. */
function FigureBody() {
  return (
    <>
      {/* Body with a darker diagonal half. */}
      <path d="M 30 460 C 46 392, 80 338, 140 318 L 260 318 C 320 338, 354 392, 370 460 Z" fill="#3a5bb0" />
      <g clipPath="url(#saans-figure-body)">
        <path d="M 220 300 L 420 300 L 420 470 L 220 470 Z" fill="#26397a" />
        <path d="M 236 470 C 250 420, 300 380, 380 360 L 380 392 C 312 410, 272 436, 262 470 Z" fill="#3a5bb0" />
      </g>
      {/* Collar bands and neck. */}
      <ellipse cx="200" cy="318" rx="128" ry="74" fill="#f2a65a" />
      <ellipse cx="200" cy="312" rx="104" ry="60" fill="#e8673a" />
      <ellipse cx="200" cy="304" rx="78" ry="46" fill="#1e5560" />
    </>
  );
}

/** Capsule head with a lit side; closed or open eyes and the N95 are shown by CSS on data-air. */
function FigureHead() {
  return (
    <g className="f-head">
      <circle cx="110" cy="196" r="30" fill="#2c7484" />
      <circle cx="290" cy="196" r="30" fill="#2c7484" />
      <rect x="108" y="58" width="184" height="244" rx="92" fill="#2c7484" />
      {/* Lit side of the face. */}
      <circle cx="168" cy="196" r="118" fill="#3c90a0" clipPath="url(#saans-figure-head)" />
      <g className="f-eyes-closed" fill="none" stroke="#0f3138" strokeWidth="9" strokeLinecap="round">
        <path d="M 144 198 Q 162 184 180 198" />
        <path d="M 220 198 Q 238 184 256 198" />
      </g>
      <g className="f-eyes-open" fill="#0f3138">
        <circle cx="162" cy="196" r="17" />
        <circle cx="238" cy="196" r="17" />
      </g>
      <g className="f-mask">
        <path d="M 128 226 C 160 214, 240 214, 272 226 C 276 252, 252 288, 200 296 C 148 288, 124 252, 128 226 Z" fill="#eef3f5" />
        <path d="M 200 218 L 200 294" stroke="#c7d2d7" strokeWidth="3" />
        <path d="M 132 232 L 98 204 M 268 232 L 302 204" stroke="#eef3f5" strokeWidth="5" strokeLinecap="round" />
      </g>
    </g>
  );
}

/**
 * A flat geometric character (original design, front facing): capsule head with a lit side, dot eyes,
 * orange collar, split-tone body. Clean air: eyes closed, head lifts with each deep breath, fresh-air curls.
 * Poor and above: eyes open, head lowered, an N95 on. Head pose and mask fade are driven by CSS on data-air.
 */
function Figure({ masked }: { masked: boolean }) {
  return (
    <svg className="figure" data-air={masked ? "masked" : "clean"} viewBox="0 0 400 460" preserveAspectRatio="xMidYMax meet" focusable="false">
      <defs>
        <clipPath id="saans-figure-body">
          <path d="M 30 460 C 46 392, 80 338, 140 318 L 260 318 C 320 338, 354 392, 370 460 Z" />
        </clipPath>
        <clipPath id="saans-figure-head">
          <rect x="108" y="58" width="184" height="244" rx="92" />
        </clipPath>
      </defs>
      <g className="f-breath">
        <FigureBody />
        <FigureHead />
        <g className="f-air" fill="none" stroke="#7fe3c4" strokeWidth="5" strokeLinecap="round">
          <path d="M 120 300 C 104 276, 128 262, 116 240" />
          <path d="M 286 304 C 302 280, 276 266, 290 244" />
        </g>
      </g>
    </svg>
  );
}

/**
 * One stream of moving air: fractal noise stretched along the wind (low x frequency, higher y), turned into
 * soft wisps in the smog tone. Rendered once at two viewport widths side by side (stitched, so the seam is
 * invisible) and slid sideways with a transform, so the motion costs no repaints.
 */
function AirLayer({ id, frequency, octaves }: { id: string; frequency: string; octaves: number }) {
  const filter = `saans-air-${id}`;
  return (
    <svg className={`air-stream ${id}`} preserveAspectRatio="none" focusable="false">
      <defs>
        <filter id={filter} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency={frequency} numOctaves={octaves} seed={id === "far" ? 7 : 19} stitchTiles="stitch" />
          {/* Keep only the denser half of the noise as alpha: wisps with clear air between them. */}
          <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 2.2 -0.62" />
          <feGaussianBlur stdDeviation="10 3" result="wisps" />
          <feFlood className="air-tone" />
          <feComposite in2="wisps" operator="in" />
        </filter>
      </defs>
      <rect width="50%" height="100%" filter={`url(#${filter})`} />
      <rect x="50%" width="50%" height="100%" filter={`url(#${filter})`} />
    </svg>
  );
}

/** Haze colour and density are set in styles/tokens.css from data-level, so no inline style is needed. */
export function SmogLayer({ level }: Props) {
  return (
    <div className="smog" aria-hidden="true" data-level={level ?? "none"}>
      <div className="smog-haze">
        <AirLayer id="far" frequency="0.0016 0.009" octaves={3} />
        <AirLayer id="near" frequency="0.003 0.018" octaves={2} />
      </div>
      <Figure masked={wearsMask(level)} />
    </div>
  );
}
