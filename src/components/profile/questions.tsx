/** The first two profile questions: where the family is (and the plan language), and who is sensitive. */
import { CityRow, type CityRowProps } from "./CityRow";
import { Chip, Question, Select } from "./controls";
import type { QuestionProps } from "./questionProps";
import { HOUSEHOLD, LANGUAGE_OPTIONS } from "./options";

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
      <Select
        id={`${id}-lang`}
        label="Plan language"
        value={form.language}
        options={LANGUAGE_OPTIONS}
        onPick={(language) => onChange({ language })}
      />
    </Question>
  );
}

/** Who at home is more sensitive to smoke. */
export function HouseholdQuestion({ form, answer, onChange }: QuestionProps) {
  return (
    <Question index={1} answer={answer}>
      <div className="chips">
        {HOUSEHOLD.map(({ key, label }) => (
          <Chip
            key={key}
            checked={form[key]}
            label={label}
            onToggle={(on) => onChange({ [key]: on })}
          />
        ))}
      </div>
    </Question>
  );
}
