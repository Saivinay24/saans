// Dev check: confirms the configured key and model return structured JSON.
// Run: node --env-file=.env.local scripts/probe-gemini.mjs
import { GoogleGenAI } from "@google/genai";

const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash";
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const started = Date.now();
const response = await ai.models.generateContent({
  model,
  contents: 'Return {"ok":true}',
  config: {
    responseMimeType: "application/json",
    responseJsonSchema: { type: "object", properties: { ok: { type: "boolean" } }, required: ["ok"] },
    thinkingConfig: { thinkingBudget: 0 },
  },
});
console.log(model, `${Date.now() - started} ms`, response.text);
