"use client";

import { useId } from "react";
import { PinIcon } from "@/components/Icons";
import type { FormState } from "@/components/formState";
import {
  LANGUAGES,
  type Activity,
  type CommuteMode,
  type CookingFuel,
  type LanguageCode,
} from "@/lib/schemas";

const HOUSEHOLD: {
  key:
    | "children"
    | "elderly"
    | "respiratoryCondition"
    | "heartCondition"
    | "pregnancy";
  label: string;
}[] = [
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

/** The setup steps, in order. One question group per screen. */
export const STEPS = [
  "Where are you?",
  "Who lives with you?",
  "What takes you outside?",
  "Your home",
] as const;
export const LAST_STEP = STEPS.length - 1;

interface Props {
  /** Which step to show (0 to LAST_STEP). */
  readonly step: number;
  readonly onBack: () => void;
  readonly form: FormState;
  readonly busy: boolean;
  readonly locating: boolean;
  readonly onChange: (patch: Partial<FormState>) => void;
  readonly onLocate: () => void;
  readonly onSubmit: () => void;
}

/**
 * The household profile as a short guided setup: one fieldset per step, one primary button.
 * Submitting a step moves to the next (native validation runs first); the last step builds the plan.
 */
export function ProfileForm({
  step,
  onBack,
  form,
  busy,
  locating,
  onChange,
  onLocate,
  onSubmit,
}: Props) {
  const id = useId();
  const toggleActivity = (activity: Activity, on: boolean) =>
    onChange({
      activities: on
        ? [...form.activities, activity]
        : form.activities.filter((a) => a !== activity),
    });

  return (
    <form
      className="profile"
      aria-describedby={`${id}-hint`}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <div className="progress">
        <p id={`${id}-hint`} className="hint">
          Step {step + 1} of {STEPS.length}
          {step === 0
            ? ". Takes about 20 seconds. Nothing you enter is stored."
            : ""}
        </p>
        <div className="bar" aria-hidden="true">
          <span style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>
      </div>

      {step === 0 && (
        <fieldset>
          <legend>{STEPS[0]}</legend>
          <label htmlFor={`${id}-city`}>City</label>
          <div className="row">
            <input
              id={`${id}-city`}
              name="city"
              autoComplete="address-level2"
              required={!form.coords}
              maxLength={80}
              value={form.coords ? "" : form.city}
              placeholder={
                form.coords
                  ? "Using your location"
                  : "e.g. Delhi, Lucknow, Kolkata"
              }
              onChange={(e) => onChange({ city: e.target.value, coords: null })}
            />
            <button
              type="button"
              className="ghost"
              onClick={onLocate}
              disabled={locating}
              aria-pressed={form.coords !== null}
            >
              <PinIcon />
              {locating
                ? "Locating"
                : form.coords
                  ? "Located"
                  : "Use my location"}
            </button>
          </div>
          <label htmlFor={`${id}-lang`}>Plan language</label>
          <select
            id={`${id}-lang`}
            value={form.language}
            onChange={(e) =>
              onChange({ language: e.target.value as LanguageCode })
            }
          >
            {Object.entries(LANGUAGES).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </fieldset>
      )}

      {step === 1 && (
        <fieldset>
          <legend>{STEPS[1]}</legend>
          <div className="chips">
            {HOUSEHOLD.map(({ key, label }) => (
              <label key={key} className="chip">
                <input
                  type="checkbox"
                  checked={form[key]}
                  onChange={(e) => onChange({ [key]: e.target.checked })}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {step === 2 && (
        <fieldset>
          <legend>{STEPS[2]}</legend>
          <div className="chips">
            {(Object.keys(ACTIVITY_LABELS) as Activity[]).map((activity) => (
              <label key={activity} className="chip">
                <input
                  type="checkbox"
                  checked={form.activities.includes(activity)}
                  onChange={(e) => toggleActivity(activity, e.target.checked)}
                />
                <span>{ACTIVITY_LABELS[activity]}</span>
              </label>
            ))}
          </div>
          <label htmlFor={`${id}-commute`}>Daily commute</label>
          <select
            id={`${id}-commute`}
            value={form.commuteMode}
            onChange={(e) =>
              onChange({ commuteMode: e.target.value as CommuteMode })
            }
          >
            {(Object.keys(COMMUTE_LABELS) as CommuteMode[]).map((mode) => (
              <option key={mode} value={mode}>
                {COMMUTE_LABELS[mode]}
              </option>
            ))}
          </select>
          {form.commuteMode !== "none" && (
            <div className="pair">
              <div>
                <label htmlFor={`${id}-km`}>Km per day, both ways</label>
                <input
                  id={`${id}-km`}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={300}
                  step={1}
                  value={form.commuteKmPerDay}
                  onChange={(e) =>
                    onChange({ commuteKmPerDay: Number(e.target.value) })
                  }
                />
              </div>
              <div>
                <label htmlFor={`${id}-days`}>Days per week</label>
                <input
                  id={`${id}-days`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={7}
                  step={1}
                  value={form.commuteDaysPerWeek}
                  onChange={(e) =>
                    onChange({ commuteDaysPerWeek: Number(e.target.value) })
                  }
                />
              </div>
            </div>
          )}
        </fieldset>
      )}

      {step === 3 && (
        <fieldset>
          <legend>{STEPS[3]}</legend>
          <label htmlFor={`${id}-fuel`}>Cooking fuel</label>
          <select
            id={`${id}-fuel`}
            value={form.cookingFuel}
            onChange={(e) =>
              onChange({ cookingFuel: e.target.value as CookingFuel })
            }
          >
            {(Object.keys(FUEL_LABELS) as CookingFuel[]).map((fuel) => (
              <option key={fuel} value={fuel}>
                {FUEL_LABELS[fuel]}
              </option>
            ))}
          </select>
          <div className="chips">
            <label className="chip">
              <input
                type="checkbox"
                checked={form.hasPurifier}
                onChange={(e) => onChange({ hasPurifier: e.target.checked })}
              />
              <span>We have an air purifier</span>
            </label>
            <label className="chip">
              <input
                type="checkbox"
                checked={form.usesCoilsOrIncense}
                onChange={(e) =>
                  onChange({ usesCoilsOrIncense: e.target.checked })
                }
              />
              <span>Mosquito coils or incense</span>
            </label>
            <label className="chip">
              <input
                type="checkbox"
                checked={form.indoorSmoking}
                onChange={(e) => onChange({ indoorSmoking: e.target.checked })}
              />
              <span>Someone smokes indoors</span>
            </label>
          </div>
        </fieldset>
      )}

      <div className="step-actions">
        {step > 0 && (
          <button type="button" className="ghost" onClick={onBack}>
            Back
          </button>
        )}
        <button type="submit" className="primary" disabled={busy}>
          {step < LAST_STEP
            ? "Next"
            : busy
              ? "Building your plan"
              : "Build today's plan"}
        </button>
      </div>
    </form>
  );
}
