/**
 * Ambient smog behind the whole page, driven by today's CPCB band.
 * Good air is nearly clear; each band thickens a brown-grey haze lightly tinted by the band colour.
 * Purely decorative: hidden from assistive tech, ignores pointer events, static under reduced motion.
 */

/**
 * Haze opacity per CPCB band level (0 Good ... 5 Severe).
 * All small text sits on glass cards, so only large headings meet the bare haze; at the 0.7 cap the darkest
 * overlap still keeps them above 4.5:1 (measured with a forced Severe density).
 */
export const SMOG_DENSITY = [0.05, 0.16, 0.3, 0.44, 0.57, 0.7] as const;

interface Props {
  /** CPCB band level, or null before any plan exists (no haze). */
  readonly level: number | null;
  readonly bandColor: string;
}

export function smogDensity(level: number | null): number {
  if (level === null) return 0;
  return SMOG_DENSITY[Math.min(Math.max(Math.round(level), 0), SMOG_DENSITY.length - 1)] ?? 0;
}

export function SmogLayer({ level, bandColor }: Props) {
  return (
    <div
      className="smog"
      aria-hidden="true"
      data-level={level ?? "none"}
      style={{ ["--smog-density" as string]: smogDensity(level), ["--smog-band" as string]: bandColor }}
    >
      <span className="smog-cloud one" />
      <span className="smog-cloud two" />
      <span className="smog-cloud three" />
    </div>
  );
}
