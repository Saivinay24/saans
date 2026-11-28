/** The checker for AI text: every number must come from a computed fact, in the plan language's script only. */
import type { LanguageCode, Narrative } from "@/lib/schemas";
import type { Fact } from "@/lib/domain/recommendations";
import { checkItems, mergeLines, rejectionReason } from "@/lib/domain/checkLines";
import type { VerifiedNarrative } from "@/lib/domain/narrated";

/** The display types, re-exported so callers import the checker and its results from one place. */
export type { ExplanationSource, NarratedFact, VerifiedNarrative } from "@/lib/domain/narrated";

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
