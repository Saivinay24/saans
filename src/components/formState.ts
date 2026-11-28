/** Form state for Your details, its defaults, and the conversion to a validated PlanRequest. */
import type { Activity, CommuteMode, CookingFuel, LanguageCode, PlanRequest } from "@/lib/schemas";

/** Everything the form edits. Converted to a PlanRequest on submit. */
export interface FormState {
  city: string;
  coords: { lat: number; lon: number } | null;
  language: LanguageCode;
  children: boolean;
  elderly: boolean;
  respiratoryCondition: boolean;
  heartCondition: boolean;
  pregnancy: boolean;
  activities: Activity[];
  commuteMode: CommuteMode;
  commuteKmPerDay: number;
  commuteDaysPerWeek: number;
  hasPurifier: boolean;
  cookingFuel: CookingFuel;
  usesCoilsOrIncense: boolean;
  indoorSmoking: boolean;
}

export const INITIAL_FORM: FormState = {
  city: "Delhi",
  coords: null,
  language: "en",
  children: true,
  elderly: false,
  respiratoryCondition: false,
  heartCondition: false,
  pregnancy: false,
  activities: ["morningWalk", "schoolRun"],
  commuteMode: "car",
  commuteKmPerDay: 18,
  commuteDaysPerWeek: 5,
  hasPurifier: false,
  cookingFuel: "lpg",
  usesCoilsOrIncense: false,
  indoorSmoking: false,
};

/** Form state to API request. Browser coordinates win over the typed city when present. */
export function toRequest(form: FormState): PlanRequest {
  return {
    location: form.coords ?? { city: form.city.trim() },
    language: form.language,
    household: {
      children: form.children,
      elderly: form.elderly,
      respiratoryCondition: form.respiratoryCondition,
      heartCondition: form.heartCondition,
      pregnancy: form.pregnancy,
    },
    lifestyle: {
      activities: form.activities,
      commuteMode: form.commuteMode,
      commuteKmPerDay: form.commuteMode === "none" ? 0 : form.commuteKmPerDay,
      commuteDaysPerWeek: form.commuteMode === "none" ? 0 : form.commuteDaysPerWeek,
    },
    home: {
      hasPurifier: form.hasPurifier,
      cookingFuel: form.cookingFuel,
      usesCoilsOrIncense: form.usesCoilsOrIncense,
      indoorSmoking: form.indoorSmoking,
    },
  };
}

const PEOPLE: [keyof FormState, string][] = [
  ["children", "kids"],
  ["elderly", "an elder"],
  ["respiratoryCondition", "asthma"],
  ["heartCondition", "heart condition"],
  ["pregnancy", "pregnancy"],
];

/** One short line describing the profile, for the summary bar on the plan view. */
export function summarize(form: FormState): string {
  const place = form.coords ? "Your location" : form.city.trim() || "Your city";
  const people = PEOPLE.filter(([key]) => form[key] === true).map(([, label]) => label);
  return [place, ...people].join(", ");
}
