/** Background atmosphere: band-coloured haze and a breathing character that masks up from Poor. */
import { POOR_LEVEL } from "@/lib/domain/recommendations";
import { Figure } from "./BreathingFigure";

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

/** Haze opacity for a band level, clamped to the table; clear (0) before any plan exists. */
export function smogDensity(level: number | null): number {
  if (level === null) return 0;
  return SMOG_DENSITY[Math.min(Math.max(Math.round(level), 0), SMOG_DENSITY.length - 1)] ?? 0;
}

/** True when the figure should wear a mask: the same line at which the plan advises an N95. */
export function wearsMask(level: number | null): boolean {
  return level !== null && level >= POOR_LEVEL;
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
          <feTurbulence
            type="fractalNoise"
            baseFrequency={frequency}
            numOctaves={octaves}
            seed={id === "far" ? 7 : 19}
            stitchTiles="stitch"
          />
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

/**
 * Ambient air behind the whole page, driven by today's CPCB band.
 * A quiet figure breathes deeply when the air is clean and wears an N95 from Poor upward (the same
 * threshold as the plan's mask advice); a brown-grey haze thickens over it with every band.
 * Purely decorative: hidden from assistive tech, ignores pointer events, still under reduced motion.
 *
 * Haze colour and density are set in styles/tokens.css from data-level, so no inline style is needed.
 */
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
