/** Colours for the night-sky forecast chart, keyed by CPCB band level. */
import { categoryFor, subIndex } from "@/lib/domain/aqi";
import { PM25_BREAKPOINTS } from "@/lib/constants";

/**
 * Luminous versions of the six CPCB band colours for the dark air card (index = band level).
 * Same hues as the official scale, lifted so a glowing line stays visible on near-black.
 * styles/tokens.css repeats them as --band-glow; tests/styles.test.ts keeps the two equal.
 */
export const GLOW = ["#2ee68a", "#b6f06a", "#ffd84a", "#ffa53a", "#ff4d5a", "#e0457f"] as const;

/** CPCB band level (0 Good ... 5 Severe) of a PM2.5 concentration. */
export const levelOf = (pm25: number): number =>
  categoryFor(subIndex(pm25, PM25_BREAKPOINTS)).level;

/** Glow colour for a band level; out-of-range levels clamp to the scale, and NaN gets the clean-air glow. */
export const glowAt = (level: number): string =>
  GLOW[Math.min(Math.max(level, 0), GLOW.length - 1)] ?? GLOW[0];

/** Glow colour for a PM2.5 concentration. */
export const glowFor = (pm25: number): string => glowAt(levelOf(pm25));
