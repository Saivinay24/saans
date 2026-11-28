/** Gemini narration: picks the generator, asks once with a schema, caches by prompt. Server-only. */
import "server-only";
import { createHash } from "node:crypto";
import { NARRATIVE_CACHE_TTL_MS } from "@/lib/constants";
import { TtlCache } from "@/lib/cache";
import { getConfig } from "@/lib/config";
import type { Plan } from "@/lib/domain/plan";
import { NarrativeSchema, type LanguageCode, type Narrative } from "@/lib/schemas";
import { logger } from "@/lib/logger";
import { buildPrompt, SYSTEM_INSTRUCTION } from "./geminiPrompt";
import { geminiGenerator, type GenerateJson } from "./geminiClient";
import { narrativeJsonSchema } from "./geminiSchema";

/** The generator type, re-exported for callers that inject a fake model. */
export type { GenerateJson } from "./geminiClient";

const cache = new TtlCache<Narrative>(NARRATIVE_CACHE_TTL_MS);

/** Cache key: a hash of the full prompt, so any change in facts or language is a new entry. */
function narrativeKey(prompt: string): string {
  return createHash("sha256").update(prompt).digest("hex");
}

/** The injected generator, else the Gemini API when a key is configured, else none. */
function generatorFor(generate?: GenerateJson): GenerateJson | null {
  if (generate) return generate;
  const config = getConfig();
  if (!config.GEMINI_API_KEY) return null;
  return geminiGenerator({
    apiKey: config.GEMINI_API_KEY,
    model: config.GEMINI_MODEL,
    timeoutMs: config.GEMINI_TIMEOUT_MS,
    thinkingBudget: config.GEMINI_THINKING_BUDGET,
  });
}

/** One model call, schema-checked: the narrative, or null (logged) when the reply or the call fails. */
async function askModel(generator: GenerateJson, prompt: string, factIds: readonly string[]) {
  try {
    const raw = await generator(SYSTEM_INSTRUCTION, prompt, narrativeJsonSchema(factIds));
    const parsed = NarrativeSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
    logger.warn("Gemini output failed schema validation");
  } catch (err) {
    logger.warn("Gemini call failed", err instanceof Error ? err.message.slice(0, 200) : "unknown");
  }
  return null;
}

/**
 * Ask Gemini to narrate the plan. Returns null on any failure (no key, timeout, bad JSON):
 * the caller then serves the verified rule text, so the app never breaks because the model did.
 */
export async function narratePlan(
  plan: Plan,
  language: LanguageCode,
  generate?: GenerateJson,
): Promise<Narrative | null> {
  const generator = generatorFor(generate);
  if (!generator) return null;
  const prompt = buildPrompt(plan, language);
  const key = narrativeKey(prompt);
  const cached = cache.get(key);
  if (cached) return cached;
  const narrative = await askModel(
    generator,
    prompt,
    plan.facts.map((f) => f.id),
  );
  if (narrative) cache.set(key, narrative);
  return narrative;
}
