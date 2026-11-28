/** What each profile question offers, in the words people see, and the one-line answer each bar shows. */
import type { FormState } from "@/components/formState";
import {
  ACTIVITIES,
  COMMUTE_MODES,
  COOKING_FUELS,
  LANGUAGE_CODES,
  LANGUAGES,
  type Activity,
  type CommuteMode,
  type CookingFuel,
} from "@/lib/schemas";

/** The household flags the form asks about. */
export type HouseholdKey =
  "children" | "elderly" | "respiratoryCondition" | "heartCondition" | "pregnancy";

/** A choice as shown: the stored value and its label. */
export interface Option<T extends string> {
  readonly value: T;
  readonly label: string;
}

/** The household checkboxes, in display order. */
export const HOUSEHOLD: ReadonlyArray<{ key: HouseholdKey; label: string }> = [
  { key: "children", label: "Children" },
  { key: "elderly", label: "Someone over 60" },
  { key: "respiratoryCondition", label: "Asthma or a lung condition" },
  { key: "heartCondition", label: "A heart condition" },
  { key: "pregnancy", label: "Pregnancy" },
];

const ACTIVITY_LABELS: Record<Activity, string> = {
  morningWalk: "Walk",
  run: "Run or workout",
  schoolRun: "School drop-off",
  outdoorPlay: "Kids playing outside",
  outdoorWork: "Work outdoors",
};

const COMMUTE_LABELS: Record<CommuteMode, string> = {
  car: "Car",
  twoWheeler: "Two-wheeler",
  autoRickshaw: "Auto-rickshaw",
  bus: "Bus",
  metro: "Metro",
  walkOrCycle: "Walk or cycle",
  none: "No regular commute",
};

const FUEL_LABELS: Record<CookingFuel, string> = {
  lpg: "LPG gas",
  electric: "Induction or electric",
  biomass: "Wood, coal or dung",
};

/** Options in schema order, so the form can never offer a value the API would reject. */
const optionsOf = <T extends string>(
  values: readonly T[],
  labels: Readonly<Record<T, string>>,
): Array<Option<T>> => values.map((value) => ({ value, label: labels[value] }));

/** Language picker choices. */
export const LANGUAGE_OPTIONS = optionsOf(LANGUAGE_CODES, LANGUAGES);
/** Outdoor activity chips. */
export const ACTIVITY_OPTIONS = optionsOf(ACTIVITIES, ACTIVITY_LABELS);
/** Commute mode choices. */
export const COMMUTE_OPTIONS = optionsOf(COMMUTE_MODES, COMMUTE_LABELS);
/** Cooking fuel choices. */
export const FUEL_OPTIONS = optionsOf(COOKING_FUELS, FUEL_LABELS);

/** The four questions, in order. Each is a collapsible bar that shows its current answer when closed. */
export const QUESTIONS = [
  "Where are you?",
  "Who lives with you?",
  "What takes you outside?",
  "Your home",
] as const;

/** One-line answer shown on each closed bar, so people see their whole profile at a glance. */
export function answerSummaries(form: FormState): [string, string, string, string] {
  const where = `${form.coords ? "Your location" : form.city.trim() || "No city yet"}, ${LANGUAGES[form.language]}`;
  const people = HOUSEHOLD.filter(({ key }) => form[key]).map(({ label }) => label);
  const outside = [
    ...form.activities.map((a) => ACTIVITY_LABELS[a]),
    COMMUTE_LABELS[form.commuteMode],
  ];
  const extras = [
    form.hasPurifier && "purifier",
    form.usesCoilsOrIncense && "coils or incense",
    form.indoorSmoking && "smoking indoors",
  ].filter(Boolean);
  return [
    where,
    people.length > 0 ? people.join(", ") : "Adults only",
    outside.join(", "),
    [FUEL_LABELS[form.cookingFuel], ...extras].join(", "),
  ];
}
