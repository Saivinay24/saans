/** The city row: a city input and a "Use my location" button; typing a city clears any device location. */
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

const locateLabel = (locating: boolean, located: boolean) =>
  locating ? "Locating" : located ? "Located" : "Use my location";

/** The city field; it shows empty with a hint while a device location is in use. */
function CityInput({ id, form, onChange, cityRef, cityMissing, onCityEdit }: CityRowProps) {
  return (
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
  );
}

/** Requests the device location; pressed while one is in use. */
function LocateButton({ form, locating, onLocate }: CityRowProps) {
  return (
    <button
      type="button"
      className="ghost"
      onClick={onLocate}
      disabled={locating}
      aria-pressed={form.coords !== null}
    >
      <PinIcon />
      {locateLabel(locating, form.coords !== null)}
    </button>
  );
}

/** The city input and the "Use my location" button side by side. */
export function CityRow(props: CityRowProps) {
  return (
    <div className="row">
      <CityInput {...props} />
      <LocateButton {...props} />
    </div>
  );
}
