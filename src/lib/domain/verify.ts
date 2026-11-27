import { NUMBER_MATCH_TOLERANCE } from "@/lib/constants";
import type { Fact } from "@/lib/domain/recommendations";
import type { Narrative } from "@/lib/schemas";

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

/** Value of a Unicode decimal digit (Devanagari, Bengali, Tamil, Telugu...), found by walking back to its block's zero. */
function digitValue(ch: string): string {
  const cp = ch.codePointAt(0) ?? 0;
  for (let k = 0; k <= 9; k++) {
    const prev = String.fromCodePoint(cp - k - 1);
    if (!/\p{Nd}/u.test(prev)) return String(k);
  }
  return ch;
}

/** Every number in a sentence, with Indic digits normalised and named tokens (PM2.5, N95...) ignored. */
export function extractNumbers(text: string): number[] {
  const ascii = text.replace(/\p{Nd}/gu, (ch) => (/[0-9]/.test(ch) ? ch : digitValue(ch)));
  const cleaned = ascii.replace(NAMED_TOKENS, " ").replace(/(\d),(?=\d)/g, "$1");
  return (cleaned.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
}

function isGrounded(value: number, allowed: readonly number[]): boolean {
  return allowed.some((a) => (a === 0 ? value === 0 : Math.abs(value - a) / Math.abs(a) <= NUMBER_MATCH_TOLERANCE));
}

/** Numbers in `text` that do not match any allowed figure. Empty means grounded. */
export function ungroundedNumbers(text: string, allowed: readonly number[]): number[] {
  return extractNumbers(text).filter((n) => !isGrounded(n, [...allowed, ...ALWAYS_ALLOWED]));
}

export type ExplanationSource = "ai" | "rules";

/** A fact as displayed: title, explanation and impact either all from Gemini (verified) or all from the rules. */
export interface NarratedFact extends Fact {
  readonly explanation: string;
  readonly source: ExplanationSource;
}

interface AiLines {
  readonly title: string;
  readonly explanation: string;
  readonly impact?: string;
}

export interface VerifiedNarrative {
  readonly headline: string | null;
  readonly overview: string | null;
  readonly facts: NarratedFact[];
  /** Why AI text was rejected, per fact id or "headline"/"overview". Shown in logs, never to users. */
  readonly rejections: { readonly target: string; readonly reason: string }[];
}

/**
 * The checker for the generator. An AI explanation is kept only if it targets a real fact and every
 * number it states appears in that fact (or the headline AQI/PM2.5). Anything else falls back to the
 * deterministic rule text, so a hallucinated figure never reaches the family.
 */
export function verifyNarrative(narrative: Narrative | null, facts: readonly Fact[]): VerifiedNarrative {
  const rejections: { target: string; reason: string }[] = [];
  const contextNumbers = facts.find((f) => f.id === "health-advisory")?.numbers ?? [];
  const allNumbers = facts.flatMap((f) => f.numbers);
  const byId = new Map<string, AiLines>();

  for (const item of narrative?.items ?? []) {
    const fact = facts.find((f) => f.id === item.id);
    if (!fact) {
      rejections.push({ target: item.id, reason: "unknown fact id" });
      continue;
    }
    if (byId.has(item.id)) continue;
    const impact = item.impact?.trim() ? item.impact.trim() : undefined;
    const bad = ungroundedNumbers([item.title, item.explanation, impact ?? ""].join(" "), [...fact.numbers, ...contextNumbers]);
    if (bad.length > 0) {
      rejections.push({ target: item.id, reason: `ungrounded numbers: ${bad.join(", ")}` });
      continue;
    }
    byId.set(item.id, { title: item.title.trim(), explanation: item.explanation.trim(), impact });
  }

  const checkFree = (target: "headline" | "overview", text: string | undefined): string | null => {
    if (!text) return null;
    const bad = ungroundedNumbers(text, allNumbers);
    if (bad.length === 0) return text.trim();
    rejections.push({ target, reason: `ungrounded numbers: ${bad.join(", ")}` });
    return null;
  };

  return {
    headline: checkFree("headline", narrative?.headline),
    overview: checkFree("overview", narrative?.overview),
    facts: facts.map((fact) => {
      const ai = byId.get(fact.id);
      if (!ai) return { ...fact, explanation: fact.detail, source: "rules" };
      // Keep the impact slot only where the rule defined one, so the model cannot add claims.
      const impact = fact.impact === undefined ? undefined : (ai.impact ?? fact.impact);
      return { ...fact, title: ai.title, explanation: ai.explanation, impact, source: "ai" };
    }),
    rejections,
  };
}
