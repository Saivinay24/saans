/** The shapes a verified narrative takes: each fact as displayed, where its words came from, and what was rejected. */
import type { Fact } from "@/lib/domain/recommendations";

/** Where a line shown to the family came from: Gemini (verified) or the rules. */
export type ExplanationSource = "ai" | "rules";

/** A fact as displayed: title, explanation and impact either all from Gemini (verified) or all from the rules. */
export interface NarratedFact extends Fact {
  readonly explanation: string;
  readonly source: ExplanationSource;
}

/** The AI's lines for one fact, after they passed. */
export interface AiLines {
  readonly title: string;
  readonly explanation: string;
  readonly impact?: string;
}

/** What survived verification: the headline and overview (or null), every fact as shown, and why lines were rejected. */
export interface VerifiedNarrative {
  readonly headline: string | null;
  readonly overview: string | null;
  readonly facts: NarratedFact[];
  /** Why AI text was rejected, per fact id or "headline"/"overview". Shown in logs, never to users. */
  readonly rejections: { readonly target: string; readonly reason: string }[];
}

/** One rejected line: which fact (or headline/overview) and why. */
export type Rejection = { target: string; reason: string };
