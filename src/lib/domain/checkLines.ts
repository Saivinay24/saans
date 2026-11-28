/** Checks each AI line against its own fact, and merges what passed with the rule text for the rest. */
import type { LanguageCode, Narrative } from "@/lib/schemas";
import type { Fact } from "@/lib/domain/recommendations";
import { ungroundedNumbers } from "@/lib/domain/numbers";
import { hasForeignScript } from "@/lib/domain/script";
import type { AiLines, NarratedFact, Rejection } from "@/lib/domain/narrated";

/** Why AI text fails the checks (foreign script, or a number no fact supports), or null when it passes. */
export function rejectionReason(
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
export function checkItems(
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
export function mergeLines(
  facts: readonly Fact[],
  byId: ReadonlyMap<string, AiLines>,
): NarratedFact[] {
  return facts.map((fact) => {
    const ai = byId.get(fact.id);
    if (!ai) return { ...fact, explanation: fact.detail, source: "rules" };
    // Keep the impact slot only where the rule defined one, so the model cannot add claims.
    const impact = fact.impact === undefined ? undefined : (ai.impact ?? fact.impact);
    return { ...fact, title: ai.title, explanation: ai.explanation, impact, source: "ai" };
  });
}
