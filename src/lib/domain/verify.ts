/** The checker for AI text: every number must come from a computed fact, in the plan language's script only. */
import type { LanguageCode } from "@/lib/schemas";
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
/** Unicode block of each plan language's script; English has none (Latin only). Hindi and Marathi share Devanagari. */
export const SCRIPT_BLOCKS: Record<LanguageCode, readonly [number, number] | null> = {
  en: null,
  hi: [0x0900, 0x097f],
  mr: [0x0900, 0x097f],
  bn: [0x0980, 0x09ff],
  ta: [0x0b80, 0x0bff],
  te: [0x0c00, 0x0c7f],
};

/** Danda and double danda: encoded in the Devanagari block but the shared full stop of Bengali and others. */
const SHARED_PUNCTUATION = new Set([0x0964, 0x0965]);

/** The Indic range we police: Devanagari through Malayalam. */
const INDIC_START = 0x0900;
const INDIC_END = 0x0d7f;

/**
 * True if the text uses an Indian script other than the plan language's own, e.g. a Hindi word
 * in Devanagari inside a Telugu sentence. Such lines are rejected and fall back to the verified rule text.
 */
export function hasForeignScript(text: string, language: LanguageCode): boolean {
  const own = SCRIPT_BLOCKS[language];
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp < INDIC_START || cp > INDIC_END || SHARED_PUNCTUATION.has(cp)) continue;
    if (!own || cp < own[0] || cp > own[1]) return true;
  }
  return false;
}

type Rejection = { target: string; reason: string };

/** Why AI text fails the checks (foreign script, or a number no fact supports), or null when it passes. */
function rejectionReason(text: string, allowed: readonly number[], language?: LanguageCode): string | null {
  if (language && hasForeignScript(text, language)) return `mixed script for ${language}`;
  const bad = ungroundedNumbers(text, allowed);
  return bad.length > 0 ? `ungrounded numbers: ${bad.join(", ")}` : null;
}

type NarrativeItem = Narrative["items"][number];

/** Checks the AI lines for each fact against that fact's own numbers (plus today's AQI and PM2.5). */
function checkItems(items: readonly NarrativeItem[], facts: readonly Fact[], language?: LanguageCode) {
  const rejections: Rejection[] = [];
  const contextNumbers = facts.find((f) => f.id === "health-advisory")?.numbers ?? [];
  const byId = new Map<string, AiLines>();
  for (const item of items) {
    const fact = facts.find((f) => f.id === item.id);
    if (!fact) {
      rejections.push({ target: item.id, reason: "unknown fact id" });
      continue;
    }
    if (byId.has(item.id)) continue;
    const impact = item.impact?.trim() ? item.impact.trim() : undefined;
    const reason = rejectionReason([item.title, item.explanation, impact ?? ""].join(" "), [...fact.numbers, ...contextNumbers], language);
    if (reason) rejections.push({ target: item.id, reason });
    else byId.set(item.id, { title: item.title.trim(), explanation: item.explanation.trim(), impact });
  }
  return { byId, rejections };
}

/** Shows the AI lines where they passed, and the verified rule text everywhere else. */
function mergeLines(facts: readonly Fact[], byId: ReadonlyMap<string, AiLines>): NarratedFact[] {
  return facts.map((fact) => {
    const ai = byId.get(fact.id);
    if (!ai) return { ...fact, explanation: fact.detail, source: "rules" };
    // Keep the impact slot only where the rule defined one, so the model cannot add claims.
    const impact = fact.impact === undefined ? undefined : (ai.impact ?? fact.impact);
    return { ...fact, title: ai.title, explanation: ai.explanation, impact, source: "ai" };
  });
}

/**
 * @param language when given, every line must also be written in that language's script only.
 */
export function verifyNarrative(narrative: Narrative | null, facts: readonly Fact[], language?: LanguageCode): VerifiedNarrative {
  const { byId, rejections } = checkItems(narrative?.items ?? [], facts, language);
  const allNumbers = facts.flatMap((f) => f.numbers);
  /** Headline and overview may cite any number from any fact. */
  const checkFree = (target: "headline" | "overview", text: string | undefined): string | null => {
    if (!text) return null;
    const reason = rejectionReason(text, allNumbers, language);
    if (!reason) return text.trim();
    rejections.push({ target, reason });
    return null;
  };
  const headline = checkFree("headline", narrative?.headline);
  const overview = checkFree("overview", narrative?.overview);
  return { headline, overview, facts: mergeLines(facts, byId), rejections };
}
