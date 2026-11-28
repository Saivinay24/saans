/** The Gemini API client: one structured-JSON call with a deadline, behind an injectable function type. Server-only. */
import "server-only";
import { GoogleGenAI } from "@google/genai";

/** Calls the model and returns raw JSON text. Injected so tests never hit the network. */
export type GenerateJson = (
  systemInstruction: string,
  prompt: string,
  responseSchema: object,
) => Promise<string>;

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
