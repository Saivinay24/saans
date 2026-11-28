/** The last two profile questions: time spent outdoors, and the home's indoor sources and protection. */
import type { Activity } from "@/lib/schemas";
import { Chip, Question, Select } from "./controls";
import { CommuteFields } from "./fields";
import { ACTIVITY_OPTIONS, COMMUTE_OPTIONS, FUEL_OPTIONS } from "./options";
import type { QuestionProps } from "./questionProps";

/** Time spent outdoors: activities, the commute mode and how much of it. */
export function OutsideQuestion({ id, form, answer, onChange }: QuestionProps) {
  const toggle = (activity: Activity, on: boolean) =>
    onChange({
      activities: on
        ? [...form.activities, activity]
        : form.activities.filter((a) => a !== activity),
    });
  return (
    <Question index={2} answer={answer}>
      <div className="chips">
        {ACTIVITY_OPTIONS.map(({ value, label }) => (
          <Chip
            key={value}
            checked={form.activities.includes(value)}
            label={label}
            onToggle={(on) => toggle(value, on)}
          />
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
      <Select
        id={`${id}-fuel`}
        label="Cooking fuel"
        value={form.cookingFuel}
        options={FUEL_OPTIONS}
        onPick={(cookingFuel) => onChange({ cookingFuel })}
      />
      <div className="chips">
        <Chip
          checked={form.hasPurifier}
          label="We have an air purifier"
          onToggle={(hasPurifier) => onChange({ hasPurifier })}
        />
        <Chip
          checked={form.usesCoilsOrIncense}
          label="Mosquito coils or incense"
          onToggle={(usesCoilsOrIncense) => onChange({ usesCoilsOrIncense })}
        />
        <Chip
          checked={form.indoorSmoking}
          label="Someone smokes indoors"
          onToggle={(indoorSmoking) => onChange({ indoorSmoking })}
        />
      </div>
    </Question>
  );
}
