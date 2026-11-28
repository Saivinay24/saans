/** Every request and AI response shape, as zod schemas. The single source of truth for allowed values. */
import { z } from "zod";

// These schemas also reach the browser, where the CSP forbids eval. Without this, zod probes Function("")
// once to decide whether to compile validators, which the browser reports as a CSP violation.
z.config({ jitless: true });

/** Languages the narrative can be written in. Codes are BCP-47. */
export const LANGUAGE_CODES = ["en", "hi", "bn", "mr", "te", "ta"] as const;
export type LanguageCode = (typeof LANGUAGE_CODES)[number];
export const LANGUAGES: Readonly<Record<LanguageCode, string>> = {
  en: "English",
  hi: "Hindi",
  bn: "Bengali",
  mr: "Marathi",
  te: "Telugu",
  ta: "Tamil",
};

export const COMMUTE_MODES = ["car", "twoWheeler", "autoRickshaw", "bus", "metro", "walkOrCycle", "none"] as const;
export type CommuteMode = (typeof COMMUTE_MODES)[number];

export const ACTIVITIES = ["morningWalk", "run", "schoolRun", "outdoorPlay", "outdoorWork"] as const;
export type Activity = (typeof ACTIVITIES)[number];

export const COOKING_FUELS = ["lpg", "electric", "biomass"] as const;
export type CookingFuel = (typeof COOKING_FUELS)[number];

const trimmed = (max: number) => z.string().trim().min(1).max(max);

/** Where the family is: a city name to geocode, or coordinates from the browser. */
export const LocationSchema = z.union([
  z.object({ city: trimmed(80).regex(/^[\p{L}\p{M} .,'-]+$/u, "City may contain letters, spaces and . , ' - only") }),
  z.object({ lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180) }),
]);

export const HouseholdSchema = z.object({
  children: z.boolean(),
  elderly: z.boolean(),
  respiratoryCondition: z.boolean(),
  heartCondition: z.boolean(),
  pregnancy: z.boolean(),
});
export type Household = z.infer<typeof HouseholdSchema>;

export const LifestyleSchema = z.object({
  activities: z.array(z.enum(ACTIVITIES)).max(ACTIVITIES.length),
  commuteMode: z.enum(COMMUTE_MODES),
  commuteKmPerDay: z.number().min(0).max(300),
  commuteDaysPerWeek: z.number().int().min(0).max(7),
});
export type Lifestyle = z.infer<typeof LifestyleSchema>;

export const HomeSchema = z.object({
  hasPurifier: z.boolean(),
  cookingFuel: z.enum(COOKING_FUELS),
  usesCoilsOrIncense: z.boolean(),
  indoorSmoking: z.boolean(),
});
export type Home = z.infer<typeof HomeSchema>;

export const PlanRequestSchema = z
  .object({
    location: LocationSchema,
    household: HouseholdSchema,
    lifestyle: LifestyleSchema,
    home: HomeSchema,
    language: z.enum(LANGUAGE_CODES),
  })
  .strict();
export type PlanRequest = z.infer<typeof PlanRequestSchema>;

/** What Gemini must return. Kept small so the verifier can check every field. */
export const NarrativeSchema = z.object({
  headline: z.string().min(1).max(160),
  overview: z.string().min(1).max(700),
  items: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        title: z.string().min(1).max(120),
        explanation: z.string().min(1).max(400),
        impact: z.string().max(160).optional(),
      }),
    )
    .max(20),
});
export type Narrative = z.infer<typeof NarrativeSchema>;

/**
 * JSON Schema handed to Gemini's structured output (mirrors NarrativeSchema).
 * Fact ids are an enum, so constrained decoding cannot produce an id that does not exist.
 */
export function narrativeJsonSchema(factIds: readonly string[]) {
  return {
    type: "object",
    properties: {
      headline: { type: "string", description: "One short, calm line for the family, max 12 words." },
      overview: { type: "string", description: "2 sentences: who at home is most at risk today and the single most important move." },
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string", enum: [...factIds], description: "The id of the fact being explained." },
            title: { type: "string", description: "The fact's title in the requested language, max 8 words." },
            explanation: {
              type: "string",
              description: "One or two short sentences (max 35 words): what to do and its direct impact, using only numbers present in that fact.",
            },
            impact: { type: "string", description: "The fact's impact line in the requested language, max 12 words; empty string if the fact has none." },
          },
          required: ["id", "title", "explanation", "impact"],
        },
      },
    },
    required: ["headline", "overview", "items"],
  } as const;
}
