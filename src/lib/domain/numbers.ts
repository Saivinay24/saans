/** Number grounding: which figures a sentence states, and which of them no computed fact supports. */
import { NUMBER_MATCH_TOLERANCE } from "@/lib/constants";

/** "PM", "N", "CO", "NO" as Gemini writes them in Latin, Devanagari, Bengali, Tamil and Telugu. */
const PM = String.raw`(?:(?<![A-Za-z])PM|पीएम|पी\.एम\.|পিএম|பிஎம்|పీఎం)`;
const N = String.raw`(?:(?<![A-Za-z])N|एन|এন|என்|ఎన్)`;
const CO = String.raw`(?:(?<![A-Za-z])CO|सीओ|সিও|சிஓ|సీఓ)`;
const NO = String.raw`(?:(?<![A-Za-z])NO|एनओ|এনও)`;

/**
 * Pollutant and product names whose digits are part of the name, not a claim
 * (PM2.5, PM10, N95, CO2, NO2, MERV-13), in any script the model writes them in.
 */
const NAMED_TOKENS = new RegExp(
  String.raw`${PM}\s?-?2[.,]5|${PM}\s?-?10(?!\d)|${N}\s?-?95(?!\d)|${CO}\s?-?2(?!\d)|${NO}\s?-?2(?!\d)|MERV[\s-]?13|PM₂.₅|CO₂|NO₂`,
  "giu",
);

/** Numbers any sentence may use without a source: zero and one ("one hour", "1 room"). */
const ALWAYS_ALLOWED = [0, 1];

/**
 * Value of a Unicode decimal digit (Devanagari, Bengali, Tamil, Telugu...). Digits come in runs of ten from
 * zero, and some runs sit back to back (the mathematical digit sets), so count back to the start of the run.
 */
function digitValue(ch: string): string {
  const cp = Number(ch.codePointAt(0));
  let k = 0;
  while (/\p{Nd}/u.test(String.fromCodePoint(cp - k - 1))) k++;
  return String(k % 10);
}

/** Every number in a sentence, with Indic digits normalised and named tokens (PM2.5, N95...) ignored. */
export function extractNumbers(text: string): number[] {
  const ascii = text.replace(/\p{Nd}/gu, (ch) => (/[0-9]/.test(ch) ? ch : digitValue(ch)));
  const cleaned = ascii.replace(NAMED_TOKENS, " ").replace(/(\d),(?=\d)/g, "$1");
  return (cleaned.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
}

/** True when `value` is within tolerance of some allowed figure (zero must match exactly). */
function isGrounded(value: number, allowed: readonly number[]): boolean {
  return allowed.some((a) =>
    a === 0 ? value === 0 : Math.abs(value - a) / Math.abs(a) <= NUMBER_MATCH_TOLERANCE,
  );
}

/** Numbers in `text` that do not match any allowed figure. Empty means grounded. */
export function ungroundedNumbers(text: string, allowed: readonly number[]): number[] {
  return extractNumbers(text).filter((n) => !isGrounded(n, [...allowed, ...ALWAYS_ALLOWED]));
}
