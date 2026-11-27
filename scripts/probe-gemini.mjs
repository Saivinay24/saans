// Dev probe: checks the configured key against candidate models. Run: node --env-file=.env.local scripts/probe-gemini.mjs
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const schema = { type: "object", properties: { ok: { type: "boolean" } }, required: ["ok"] };
for (const model of ["gemini-2.5-flash", "gemini-3.5-flash", "gemini-flash-latest"]) {
  const started = Date.now();
  try {
    const r = await ai.models.generateContent({
      model,
      contents: 'Return {"ok":true}',
      config: { responseMimeType: "application/json", responseJsonSchema: schema, thinkingConfig: { thinkingBudget: 0 } },
    });
    console.log(model, `${Date.now() - started} ms`, r.text);
  } catch (e) {
    console.log(model, "ERROR", String(e?.message ?? e).slice(0, 300));
  }
}
