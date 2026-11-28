/** Field groups used inside the profile questions: the city row and the commute distance and days. */
import type { RefObject } from "react";
import { PinIcon } from "@/components/Icons";
import type { FormState } from "@/components/formState";

/** What the city row edits and reports: the form, the field's error state, and the location request. */
export interface CityRowProps {
  readonly id: string;
  readonly form: FormState;
  readonly onChange: (patch: Partial<FormState>) => void;
  readonly cityRef: RefObject<HTMLInputElement | null>;
  readonly cityMissing: boolean;
  readonly onCityEdit: () => void;
  readonly locating: boolean;
  readonly onLocate: () => void;
}

const locateLabel = (locating: boolean, located: boolean) => (locating ? "Locating" : located ? "Located" : "Use my location");

/** The city input and the "Use my location" button; typing a city clears any device location. */
export function CityRow({ id, form, onChange, cityRef, cityMissing, onCityEdit, locating, onLocate }: CityRowProps) {
  return (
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
export function CommuteFields({ id, form, onChange }: Pick<CityRowProps, "id" | "form" | "onChange">) {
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
