/** Gemini narration: prompt, structured JSON output, timeout and cache. Server-only. */
import "server-only";
import { createHash } from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { NARRATIVE_CACHE_TTL_MS } from "@/lib/constants";
import { TtlCache } from "@/lib/cache";
import { getConfig } from "@/lib/config";
import type { Plan } from "@/lib/domain/plan";
import { NarrativeSchema, type LanguageCode, type Narrative } from "@/lib/schemas";
import { logger } from "@/lib/logger";
import { buildPrompt, SYSTEM_INSTRUCTION } from "./geminiPrompt";
import { narrativeJsonSchema } from "./geminiSchema";

/** Calls the model and returns raw JSON text. Injected so tests never hit the network. */
export type GenerateJson = (
  systemInstruction: string,
  prompt: string,
  responseSchema: object,
) => Promise<string>;

const cache = new TtlCache<Narrative>(NARRATIVE_CACHE_TTL_MS);

/** Cache key: a hash of the full prompt, so any change in facts or language is a new entry. */
function narrativeKey(prompt: string): string {
  return createHash("sha256").update(prompt).digest("hex");
}

/** How to reach the model: key, model name, deadline and thinking budget. */
export interface GeminiOptions {
  readonly apiKey: string;
  readonly model: string;
  readonly timeoutMs: number;
  /** Thinking tokens; 0 keeps latency low for this short, fact-bound writing task. */
  readonly thinkingBudget?: number;
}

/** Default generator backed by the Gemini API with structured JSON output. */
export function geminiGenerator({
  apiKey,
  model,
  timeoutMs,
  thinkingBudget,
}: GeminiOptions): GenerateJson {
  const ai = new GoogleGenAI({ apiKey });
  return async (systemInstruction, prompt, responseSchema) => {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseJsonSchema: responseSchema,
        temperature: 0.4,
        ...(thinkingBudget === undefined ? {} : { thinkingConfig: { thinkingBudget } }),
        abortSignal: AbortSignal.timeout(timeoutMs),
      },
    });
    return response.text ?? "";
  };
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
