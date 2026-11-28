/** What Gemini is told: the system rules, and a prompt built only from computed facts and enum values. */
import type { Plan } from "@/lib/domain/plan";
import { LANGUAGES, type LanguageCode } from "@/lib/schemas";

/** The rules the model writes under: explain, never invent numbers, one script, no medical advice. */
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
const SCRIPT_NAMES: Record<LanguageCode, string> = {
  en: "Latin",
  hi: "Devanagari",
  mr: "Devanagari",
  bn: "Bengali",
  te: "Telugu",
  ta: "Tamil",
};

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
