/** The commute distance and days per week, as labelled number inputs. */
import type { FormState } from "@/components/formState";

/** The form and its id prefix; changes go back as patches. */
interface CommuteProps {
  readonly id: string;
  readonly form: FormState;
  readonly onChange: (patch: Partial<FormState>) => void;
}

interface NumberProps {
  readonly id: string;
  readonly label: string;
  readonly max: number;
  readonly decimal: boolean;
  readonly value: number;
  readonly onValue: (value: number) => void;
}

/** A labelled whole-number input from 0 to `max`; `decimal` picks the mobile keypad. */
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

/** Commute distance and days per week, shown only when the family commutes. */
export function CommuteFields({ id, form, onChange }: CommuteProps) {
  return (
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
  );
}
