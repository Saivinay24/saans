/** The four profile questions. Each edits one part of FormState through onChange patches. */
import type { RefObject } from "react";
import { PinIcon } from "@/components/Icons";
import type { FormState } from "@/components/formState";
import type { Activity } from "@/lib/schemas";
import { Chip, Question, Select } from "./controls";
import { ACTIVITY_OPTIONS, COMMUTE_OPTIONS, FUEL_OPTIONS, HOUSEHOLD, LANGUAGE_OPTIONS } from "./options";

interface QuestionProps {
  /** Prefix for element ids, unique per form. */
  readonly id: string;
  readonly form: FormState;
  readonly answer: string;
  readonly onChange: (patch: Partial<FormState>) => void;
}

interface WhereProps extends QuestionProps {
  readonly cityRef: RefObject<HTMLInputElement | null>;
  readonly cityMissing: boolean;
  readonly onCityEdit: () => void;
  readonly locating: boolean;
  readonly onLocate: () => void;
}

const locateLabel = (locating: boolean, located: boolean) => (locating ? "Locating" : located ? "Located" : "Use my location");

/** City or device location, and the plan's language. */
export function WhereQuestion({ id, form, answer, onChange, cityRef, cityMissing, onCityEdit, locating, onLocate }: WhereProps) {
  return (
    <Question index={0} answer={answer}>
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
            onCityEdit();
            onChange({ city: e.target.value, coords: null });
          }}
        />
        <button type="button" className="ghost" onClick={onLocate} disabled={locating} aria-pressed={form.coords !== null}>
          <PinIcon />
          {locateLabel(locating, form.coords !== null)}
        </button>
      </div>
      {cityMissing && (
        <p id={`${id}-city-error`} className="inline-error" role="alert">
          Type your city or use your location.
        </p>
      )}
      <Select id={`${id}-lang`} label="Plan language" value={form.language} options={LANGUAGE_OPTIONS} onPick={(language) => onChange({ language })} />
    </Question>
  );
}

/** Who at home is more sensitive to smoke. */
export function HouseholdQuestion({ form, answer, onChange }: QuestionProps) {
  return (
    <Question index={1} answer={answer}>
      <div className="chips">
        {HOUSEHOLD.map(({ key, label }) => (
          <Chip key={key} checked={form[key]} label={label} onToggle={(on) => onChange({ [key]: on })} />
        ))}
      </div>
    </Question>
  );
}

interface NumberProps {
  readonly id: string;
  readonly label: string;
  readonly max: number;
  readonly decimal: boolean;
  readonly value: number;
  readonly onValue: (value: number) => void;
}

function NumberField({ id, label, max, decimal, value, onValue }: NumberProps) {
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="number"
        inputMode={decimal ? "decimal" : "numeric"}
        min={0}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onValue(Number(e.target.value))}
      />
    </div>
  );
}

/** Time spent outdoors: activities, the commute mode and how much of it. */
export function OutsideQuestion({ id, form, answer, onChange }: QuestionProps) {
  const toggle = (activity: Activity, on: boolean) =>
    onChange({ activities: on ? [...form.activities, activity] : form.activities.filter((a) => a !== activity) });
  return (
    <Question index={2} answer={answer}>
      <div className="chips">
        {ACTIVITY_OPTIONS.map(({ value, label }) => (
          <Chip key={value} checked={form.activities.includes(value)} label={label} onToggle={(on) => toggle(value, on)} />
        ))}
      </div>
      <Select
        id={`${id}-commute`}
        label="Daily commute"
        value={form.commuteMode}
        options={COMMUTE_OPTIONS}
        onPick={(commuteMode) => onChange({ commuteMode })}
      />
      {form.commuteMode !== "none" && (
        <div className="pair">
          <NumberField
            id={`${id}-km`}
            label="Km per day, both ways"
            max={300}
            decimal
            value={form.commuteKmPerDay}
            onValue={(commuteKmPerDay) => onChange({ commuteKmPerDay })}
          />
          <NumberField
            id={`${id}-days`}
            label="Days per week"
            max={7}
            decimal={false}
            value={form.commuteDaysPerWeek}
            onValue={(commuteDaysPerWeek) => onChange({ commuteDaysPerWeek })}
          />
        </div>
      )}
    </Question>
  );
}

/** Indoor sources and protection: cooking fuel, purifier, coils or incense, smoking. */
export function HomeQuestion({ id, form, answer, onChange }: QuestionProps) {
  return (
    <Question index={3} answer={answer}>
      <Select id={`${id}-fuel`} label="Cooking fuel" value={form.cookingFuel} options={FUEL_OPTIONS} onPick={(cookingFuel) => onChange({ cookingFuel })} />
      <div className="chips">
        <Chip checked={form.hasPurifier} label="We have an air purifier" onToggle={(hasPurifier) => onChange({ hasPurifier })} />
        <Chip checked={form.usesCoilsOrIncense} label="Mosquito coils or incense" onToggle={(usesCoilsOrIncense) => onChange({ usesCoilsOrIncense })} />
        <Chip checked={form.indoorSmoking} label="Someone smokes indoors" onToggle={(indoorSmoking) => onChange({ indoorSmoking })} />
      </div>
    </Question>
  );
}
