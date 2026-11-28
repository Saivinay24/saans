"use client";

/** Your details: four collapsible questions and one button. Native controls only, every input labelled. */
import { useId, useRef, useState, type SubmitEvent } from "react";
import type { FormState } from "@/components/formState";
import { answerSummaries } from "./options";
import { HomeQuestion, OutsideQuestion } from "./habitQuestions";
import { HouseholdQuestion, WhereQuestion } from "./questions";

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

/** The button names what it will do: build, update, or that it is building. */
const buildLabel = (busy: boolean, hasPlan: boolean) =>
  busy ? "Building your plan" : hasPlan ? "Update plan" : "Build today's plan";

/** Submits only with a city or a location; otherwise opens the city question and points at the field. */
function useCityCheck(form: FormState, onSubmit: () => void) {
  const cityRef = useRef<HTMLInputElement>(null);
  const [cityMissing, setCityMissing] = useState(false);
  const submit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (form.coords || form.city.trim()) {
      onSubmit();
      return;
    }
    // The city lives in a collapsible bar: open it and point at the field instead of failing silently.
    const bar = e.currentTarget.querySelector("details");
    if (bar) bar.open = true;
    setCityMissing(true);
    cityRef.current?.focus();
  };
  return { cityRef, cityMissing, clearMissing: () => setCityMissing(false), submit };
}

/** The details form: four collapsible questions, each showing a one-line summary of its answer, and the build button. */
export function ProfileForm(props: Props) {
  const { form, busy, hasPlan, onChange, onSubmit } = props;
  const id = useId();
  const { cityRef, cityMissing, clearMissing, submit } = useCityCheck(form, onSubmit);
  const [where, people, outside, home] = answerSummaries(form);
  const shared = { id, form, onChange };
  return (
    <form className="profile" aria-labelledby={`${id}-title`} noValidate onSubmit={submit}>
      <div className="profile-head">
        <h2 id={`${id}-title`}>Your details</h2>
        <p className="hint">Change anything, any time. Nothing you enter is stored.</p>
      </div>
      <WhereQuestion
        {...shared}
        answer={where}
        cityRef={cityRef}
        cityMissing={cityMissing}
        onCityEdit={clearMissing}
        locating={props.locating}
        onLocate={props.onLocate}
      />
      <HouseholdQuestion {...shared} answer={people} />
      <OutsideQuestion {...shared} answer={outside} />
      <HomeQuestion {...shared} answer={home} />
      <button type="submit" className="primary build" disabled={busy}>
        {buildLabel(busy, hasPlan)}
      </button>
    </form>
  );
}
