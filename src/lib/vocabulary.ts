/** The allowed values every schema, form and rule shares: languages, commute modes, activities, cooking fuels. */

/** Languages the narrative can be written in. Codes are BCP-47. */
export const LANGUAGE_CODES = ["en", "hi", "bn", "mr", "te", "ta"] as const;
/** One of the six plan languages. */
export type LanguageCode = (typeof LANGUAGE_CODES)[number];
/** Each language's English name, as shown in the language picker and sent to the model. */
export const LANGUAGES: Readonly<Record<LanguageCode, string>> = {
  en: "English",
  hi: "Hindi",
  bn: "Bengali",
  mr: "Marathi",
  te: "Telugu",
  ta: "Tamil",
};

/** How the family gets to work or school; "none" means no daily commute. */
export const COMMUTE_MODES = [
  "car",
  "twoWheeler",
  "autoRickshaw",
  "bus",
  "metro",
  "walkOrCycle",
  "none",
] as const;
/** One commute mode. */
export type CommuteMode = (typeof COMMUTE_MODES)[number];

/** The outdoor activities a family can tell us about. */
export const ACTIVITIES = [
  "morningWalk",
  "run",
  "schoolRun",
  "outdoorPlay",
  "outdoorWork",
] as const;
/** One outdoor activity. */
export type Activity = (typeof ACTIVITIES)[number];

/** What the home cooks with; biomass is wood, dung or crop residue. */
export const COOKING_FUELS = ["lpg", "electric", "biomass"] as const;
/** One cooking fuel. */
export type CookingFuel = (typeof COOKING_FUELS)[number];
