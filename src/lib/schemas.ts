/** Every request and AI response shape, as zod schemas built on the shared vocabulary. Validated at every boundary. */
import { z } from "zod";
import { ACTIVITIES, COMMUTE_MODES, COOKING_FUELS, LANGUAGE_CODES } from "./vocabulary";

// These schemas also reach the browser, where the CSP forbids eval. Without this, zod probes Function("")
// once to decide whether to compile validators, which the browser reports as a CSP violation.
z.config({ jitless: true });

/** The allowed values, re-exported so every caller imports request shapes from one place. */
export * from "./vocabulary";

const trimmed = (max: number) => z.string().trim().min(1).max(max);

/** Where the family is: a city name to geocode, or coordinates from the browser. */
export const LocationSchema = z.union([
  z.object({
    city: trimmed(80).regex(
      /^[\p{L}\p{M} .,'-]+$/u,
      "City may contain letters, spaces and . , ' - only",
    ),
  }),
  z.object({ lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180) }),
]);

/** Who lives at home, as yes/no flags for the groups CPCB advice singles out. */
export const HouseholdSchema = z.object({
  children: z.boolean(),
  elderly: z.boolean(),
  respiratoryCondition: z.boolean(),
  heartCondition: z.boolean(),
  pregnancy: z.boolean(),
});
/** A validated household. */
export type Household = z.infer<typeof HouseholdSchema>;

/** Outdoor activities and the daily commute: mode, distance both ways, days per week. */
export const LifestyleSchema = z.object({
  activities: z.array(z.enum(ACTIVITIES)).max(ACTIVITIES.length),
  commuteMode: z.enum(COMMUTE_MODES),
  commuteKmPerDay: z.number().min(0).max(300),
  commuteDaysPerWeek: z.number().int().min(0).max(7),
});
/** A validated lifestyle. */
export type Lifestyle = z.infer<typeof LifestyleSchema>;

/** Indoor sources and protection: purifier, cooking fuel, coils or incense, indoor smoking. */
export const HomeSchema = z.object({
  hasPurifier: z.boolean(),
  cookingFuel: z.enum(COOKING_FUELS),
  usesCoilsOrIncense: z.boolean(),
  indoorSmoking: z.boolean(),
});
/** A validated home profile. */
export type Home = z.infer<typeof HomeSchema>;

/** The whole request body; unknown fields are rejected, so nothing unexpected reaches the engine. */
export const PlanRequestSchema = z
  .object({
    location: LocationSchema,
    household: HouseholdSchema,
    lifestyle: LifestyleSchema,
    home: HomeSchema,
    language: z.enum(LANGUAGE_CODES),
  })
  .strict();
/** A validated plan request. */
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
/** A validated narrative, before the verifier checks its numbers and script. */
export type Narrative = z.infer<typeof NarrativeSchema>;
