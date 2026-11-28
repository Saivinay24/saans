/** Gemini narration: prompt, structured JSON output, timeout and cache. Server-only. */
import "server-only";
import { createHash } from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { NARRATIVE_CACHE_TTL_MS } from "@/lib/constants";
import { TtlCache } from "@/lib/cache";
import { getConfig } from "@/lib/config";
import type { Plan } from "@/lib/domain/plan";
import { LANGUAGES, NarrativeSchema, narrativeJsonSchema, type LanguageCode, type Narrative } from "@/lib/schemas";
import { logger } from "@/lib/logger";

/** Calls the model and returns raw JSON text. Injected so tests never hit the network. */
export type GenerateJson = (systemInstruction: string, prompt: string, responseSchema: object) => Promise<string>;

export const SYSTEM_INSTRUCTION = [
  "You are Saans, a calm air-quality companion for Indian families during winter smog.",
  "You receive verified facts computed from live air-quality data and the family's profile.",
  "Rules:",
  "1. Explain each fact in one or two short, warm, practical sentences: what to do, when, and the direct impact.",
  "2. Use ONLY numbers that appear in that fact. Never invent, convert or round figures differently.",
  "3. Keep the terms PM2.5, N95, CO2 and AQI as written. Times stay in the given format.",
  "4. No diagnosis or medication advice; for symptoms, say to consult a doctor.",
  "5. Write everything in the requested language and ONLY in its script (the 'script' field). Never borrow a word from another Indian language or write it in another script. Plain words a 13-year-old understands.",
  "6. Return one item per fact, with the fact's exact id, its title and impact translated too.",
  "7. Match the tone to the AQI category and householdRisk. Only describe people as at risk when mostAtRisk lists them; on a Good day, say the air is good for everyone.",
].join("\n");

/** Script each language must be written in; stated explicitly because the model otherwise drifts into Devanagari. */
const SCRIPT_NAMES: Record<LanguageCode, string> = { en: "Latin", hi: "Devanagari", mr: "Devanagari", bn: "Bengali", te: "Telugu", ta: "Tamil" };

/** The user prompt: facts plus minimal context. No free-text user input reaches the model. */
export function buildPrompt(plan: Plan, language: LanguageCode): string {
  const facts = plan.facts.map(({ id, title, detail, impact }) => ({ id, title, detail, impact }));
  return JSON.stringify({
    language: LANGUAGES[language],
    script: SCRIPT_NAMES[language],
    place: plan.place.name,
    aqi: { value: plan.aqi.value, category: plan.aqi.category.label },
    householdRisk: plan.risk,
    // Only name vulnerable members when the air is above Good; otherwise the model calls a clean day risky.
    mostAtRisk: plan.aqi.category.level > 0 ? plan.sensitive : [],
    facts,
  });
}

const cache = new TtlCache<Narrative>(NARRATIVE_CACHE_TTL_MS);

function narrativeKey(prompt: string): string {
  return createHash("sha256").update(prompt).digest("hex");
}

export interface GeminiOptions {
  readonly apiKey: string;
  readonly model: string;
  readonly timeoutMs: number;
  /** Thinking tokens; 0 keeps latency low for this short, fact-bound writing task. */
  readonly thinkingBudget?: number;
}

/** Default generator backed by the Gemini API with structured JSON output. */
export function geminiGenerator({ apiKey, model, timeoutMs, thinkingBudget }: GeminiOptions): GenerateJson {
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

/**
 * Ask Gemini to narrate the plan. Returns null on any failure (no key, timeout, bad JSON):
 * the caller then serves the verified rule text, so the app never breaks because the model did.
 */
export async function narratePlan(plan: Plan, language: LanguageCode, generate?: GenerateJson): Promise<Narrative | null> {
  const config = getConfig();
  const generator =
    generate ??
    (config.GEMINI_API_KEY
      ? geminiGenerator({
          apiKey: config.GEMINI_API_KEY,
          model: config.GEMINI_MODEL,
          timeoutMs: config.GEMINI_TIMEOUT_MS,
          thinkingBudget: config.GEMINI_THINKING_BUDGET,
        })
      : null);
  if (!generator) return null;
  const prompt = buildPrompt(plan, language);
  const key = narrativeKey(prompt);
  const cached = cache.get(key);
  if (cached) return cached;
  try {
    const parsed = NarrativeSchema.safeParse(JSON.parse(await generator(SYSTEM_INSTRUCTION, prompt, narrativeJsonSchema(plan.facts.map((f) => f.id)))));
    if (!parsed.success) {
      logger.warn("Gemini output failed schema validation");
      return null;
    }
    cache.set(key, parsed.data);
    return parsed.data;
  } catch (err) {
    logger.warn("Gemini call failed", err instanceof Error ? err.message.slice(0, 200) : "unknown");
    return null;
  }
}
