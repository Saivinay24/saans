"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { PinIcon } from "@/components/Icons";
import type { FormState } from "@/components/formState";
import { LANGUAGES, type Activity, type CommuteMode, type CookingFuel, type LanguageCode } from "@/lib/schemas";

type HouseholdKey = "children" | "elderly" | "respiratoryCondition" | "heartCondition" | "pregnancy";

const HOUSEHOLD: { key: HouseholdKey; label: string }[] = [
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

const FUEL_LABELS: Record<CookingFuel, string> = { lpg: "LPG gas", electric: "Induction or electric", biomass: "Wood, coal or dung" };

/** The four questions, in order. Each is a collapsible bar that shows its current answer when closed. */
export const QUESTIONS = ["Where are you?", "Who lives with you?", "What takes you outside?", "Your home"] as const;

/** One-line answer shown on each closed bar, so people see their whole profile at a glance. */
export function answerSummaries(form: FormState): [string, string, string, string] {
  const where = `${form.coords ? "Your location" : form.city.trim() || "No city yet"}, ${LANGUAGES[form.language]}`;
  const people = HOUSEHOLD.filter(({ key }) => form[key]).map(({ label }) => label);
  const outside = [...form.activities.map((a) => ACTIVITY_LABELS[a]), COMMUTE_LABELS[form.commuteMode]];
  const extras = [form.hasPurifier && "purifier", form.usesCoilsOrIncense && "coils or incense", form.indoorSmoking && "smoking indoors"].filter(Boolean);
  return [where, people.length > 0 ? people.join(", ") : "Adults only", outside.join(", "), [FUEL_LABELS[form.cookingFuel], ...extras].join(", ")];
}

interface Props {
  readonly form: FormState;
  readonly busy: boolean;
  readonly locating: boolean;
  /** True once a plan exists: the button then reads "Update plan". */
  readonly hasPlan: boolean;
  readonly onChange: (patch: Partial<FormState>) => void;
  readonly onLocate: () => void;
  readonly onSubmit: () => void;
}

/** One collapsible question. Native <details>, so it is keyboard and screen-reader friendly without script. */
function Question({ index, answer, children }: { index: number; answer: string; children: ReactNode }) {
  return (
    <details className="question" name="profile" open={index === 0}>
      <summary>
        <span className="q-text">
          <span className="q-title">{QUESTIONS[index]}</span>
          <span className="q-answer">{answer}</span>
        </span>
        <span className="q-chevron" aria-hidden="true" />
      </summary>
      <fieldset>
        <legend className="visually-hidden">{QUESTIONS[index]}</legend>
        {children}
      </fieldset>
    </details>
  );
}

/** Your details: four collapsible questions and one button. Native controls only, every input labelled. */
export function ProfileForm({ form, busy, locating, hasPlan, onChange, onLocate, onSubmit }: Props) {
  const id = useId();
  const cityRef = useRef<HTMLInputElement>(null);
  const [cityMissing, setCityMissing] = useState(false);
  const answers = answerSummaries(form);
  const toggleActivity = (activity: Activity, on: boolean) =>
    onChange({ activities: on ? [...form.activities, activity] : form.activities.filter((a) => a !== activity) });

  return (
    <form
      className="profile"
      aria-labelledby={`${id}-title`}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!form.coords && !form.city.trim()) {
          // The city lives in a collapsible bar: open it and point at the field instead of failing silently.
          const where = e.currentTarget.querySelector("details");
          if (where) where.open = true;
          setCityMissing(true);
          cityRef.current?.focus();
          return;
        }
        onSubmit();
      }}
    >
      <div className="profile-head">
        <h2 id={`${id}-title`}>Your details</h2>
        <p className="hint">Change anything, any time. Nothing you enter is stored.</p>
      </div>

      <Question index={0} answer={answers[0]}>
        <label htmlFor={`${id}-city`}>City</label>
        <div className="row">
          <input
            id={`${id}-city`}
            ref={cityRef}
            name="city"
            autoComplete="address-level2"
            aria-invalid={cityMissing || undefined}
            aria-describedby={cityMissing ? `${id}-city-error` : undefined}
            maxLength={80}
            value={form.coords ? "" : form.city}
            placeholder={form.coords ? "Using your location" : "e.g. Delhi, Lucknow, Kolkata"}
            onChange={(e) => {
              setCityMissing(false);
              onChange({ city: e.target.value, coords: null });
            }}
          />
          <button type="button" className="ghost" onClick={onLocate} disabled={locating} aria-pressed={form.coords !== null}>
            <PinIcon />
            {locating ? "Locating" : form.coords ? "Located" : "Use my location"}
          </button>
        </div>
        {cityMissing && (
          <p id={`${id}-city-error`} className="inline-error" role="alert">
            Type your city or use your location.
          </p>
        )}
        <label htmlFor={`${id}-lang`}>Plan language</label>
        <span className="select">
          <select id={`${id}-lang`} value={form.language} onChange={(e) => onChange({ language: e.target.value as LanguageCode })}>
            {Object.entries(LANGUAGES).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </span>
      </Question>

      <Question index={1} answer={answers[1]}>
        <div className="chips">
          {HOUSEHOLD.map(({ key, label }) => (
            <label key={key} className="chip">
              <input type="checkbox" checked={form[key]} onChange={(e) => onChange({ [key]: e.target.checked })} />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </Question>

      <Question index={2} answer={answers[2]}>
        <div className="chips">
          {(Object.keys(ACTIVITY_LABELS) as Activity[]).map((activity) => (
            <label key={activity} className="chip">
              <input type="checkbox" checked={form.activities.includes(activity)} onChange={(e) => toggleActivity(activity, e.target.checked)} />
              <span>{ACTIVITY_LABELS[activity]}</span>
            </label>
          ))}
        </div>
        <label htmlFor={`${id}-commute`}>Daily commute</label>
        <span className="select">
          <select id={`${id}-commute`} value={form.commuteMode} onChange={(e) => onChange({ commuteMode: e.target.value as CommuteMode })}>
            {(Object.keys(COMMUTE_LABELS) as CommuteMode[]).map((mode) => (
              <option key={mode} value={mode}>
                {COMMUTE_LABELS[mode]}
              </option>
            ))}
          </select>
        </span>
        {form.commuteMode !== "none" && (
          <div className="pair">
            <div>
              <label htmlFor={`${id}-km`}>Km per day, both ways</label>
              <input id={`${id}-km`} type="number" inputMode="decimal" min={0} max={300} step={1} value={form.commuteKmPerDay} onChange={(e) => onChange({ commuteKmPerDay: Number(e.target.value) })} />
            </div>
            <div>
              <label htmlFor={`${id}-days`}>Days per week</label>
              <input id={`${id}-days`} type="number" inputMode="numeric" min={0} max={7} step={1} value={form.commuteDaysPerWeek} onChange={(e) => onChange({ commuteDaysPerWeek: Number(e.target.value) })} />
            </div>
          </div>
        )}
      </Question>

      <Question index={3} answer={answers[3]}>
        <label htmlFor={`${id}-fuel`}>Cooking fuel</label>
        <span className="select">
          <select id={`${id}-fuel`} value={form.cookingFuel} onChange={(e) => onChange({ cookingFuel: e.target.value as CookingFuel })}>
            {(Object.keys(FUEL_LABELS) as CookingFuel[]).map((fuel) => (
              <option key={fuel} value={fuel}>
                {FUEL_LABELS[fuel]}
              </option>
            ))}
          </select>
        </span>
        <div className="chips">
          <label className="chip">
            <input type="checkbox" checked={form.hasPurifier} onChange={(e) => onChange({ hasPurifier: e.target.checked })} />
            <span>We have an air purifier</span>
          </label>
          <label className="chip">
            <input type="checkbox" checked={form.usesCoilsOrIncense} onChange={(e) => onChange({ usesCoilsOrIncense: e.target.checked })} />
            <span>Mosquito coils or incense</span>
          </label>
          <label className="chip">
            <input type="checkbox" checked={form.indoorSmoking} onChange={(e) => onChange({ indoorSmoking: e.target.checked })} />
            <span>Someone smokes indoors</span>
          </label>
        </div>
      </Question>

      <button type="submit" className="primary build" disabled={busy}>
        {busy ? "Building your plan" : hasPlan ? "Update plan" : "Build today's plan"}
      </button>
    </form>
  );
}
