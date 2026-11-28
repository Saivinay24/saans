/** The checker for AI text: every number must come from a computed fact, in the plan language's script only. */
import type { LanguageCode } from "@/lib/schemas";
import type { Fact } from "@/lib/domain/recommendations";
import type { Narrative } from "@/lib/schemas";
import { ungroundedNumbers } from "@/lib/domain/numbers";
import { hasForeignScript } from "@/lib/domain/script";

export { extractNumbers, ungroundedNumbers } from "@/lib/domain/numbers";
export { hasForeignScript, SCRIPT_BLOCKS } from "@/lib/domain/script";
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

type Rejection = { target: string; reason: string };

/** Why AI text fails the checks (foreign script, or a number no fact supports), or null when it passes. */
function rejectionReason(
  text: string,
  allowed: readonly number[],
  language?: LanguageCode,
): string | null {
  if (language && hasForeignScript(text, language)) return `mixed script for ${language}`;
  const bad = ungroundedNumbers(text, allowed);
  return bad.length > 0 ? `ungrounded numbers: ${bad.join(", ")}` : null;
}

type NarrativeItem = Narrative["items"][number];

/** One fact's AI lines, trimmed, or the reason they fail against that fact's numbers. */
function checkItem(
  item: NarrativeItem,
  numbers: readonly number[],
  language?: LanguageCode,
): { readonly lines: AiLines } | { readonly reason: string } {
  const impact = item.impact?.trim() ? item.impact.trim() : undefined;
  const reason = rejectionReason(
    [item.title, item.explanation, impact ?? ""].join(" "),
    numbers,
    language,
  );
  return reason
    ? { reason }
    : { lines: { title: item.title.trim(), explanation: item.explanation.trim(), impact } };
}

/** Checks the AI lines for each fact against that fact's own numbers (plus today's AQI and PM2.5). */
function checkItems(
  items: readonly NarrativeItem[],
  facts: readonly Fact[],
  language?: LanguageCode,
) {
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
    const result = checkItem(item, [...fact.numbers, ...contextNumbers], language);
    if ("reason" in result) rejections.push({ target: item.id, reason: result.reason });
    else byId.set(item.id, result.lines);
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
 * The checker for the generator. An AI explanation is kept only if it targets a real fact and every
 * number it states appears in that fact (or the headline AQI/PM2.5). Anything else falls back to the
 * deterministic rule text, so a hallucinated figure never reaches the family.
 *
 * @param language when given, every line must also be written in that language's script only.
 */
export function verifyNarrative(
  narrative: Narrative | null,
  facts: readonly Fact[],
  language?: LanguageCode,
): VerifiedNarrative {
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
