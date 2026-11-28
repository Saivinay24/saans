/** The four profile questions. Each edits one part of FormState through onChange patches. */
import type { FormState } from "@/components/formState";
import type { Activity } from "@/lib/schemas";
import { Chip, Question, Select } from "./controls";
import { CityRow, CommuteFields, type CityRowProps } from "./fields";
import { ACTIVITY_OPTIONS, COMMUTE_OPTIONS, FUEL_OPTIONS, HOUSEHOLD, LANGUAGE_OPTIONS } from "./options";

interface QuestionProps {
  /** Prefix for element ids, unique per form. */
  readonly id: string;
  readonly form: FormState;
  readonly answer: string;
  readonly onChange: (patch: Partial<FormState>) => void;
}

type WhereProps = CityRowProps & { readonly answer: string };

/** City or device location, and the plan's language. */
export function WhereQuestion({ answer, ...field }: WhereProps) {
  const { id, form, onChange, cityMissing } = field;
  return (
    <Question index={0} answer={answer}>
      <label htmlFor={`${id}-city`}>City</label>
      <CityRow {...field} />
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
      {form.commuteMode !== "none" && <CommuteFields id={id} form={form} onChange={onChange} />}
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
