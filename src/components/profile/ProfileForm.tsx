"use client";

/** Your details: four collapsible questions and one button. Native controls only, every input labelled. */
import { useId, useRef, useState, type FormEvent } from "react";
import type { FormState } from "@/components/formState";
import { answerSummaries } from "./options";
import { HomeQuestion, HouseholdQuestion, OutsideQuestion, WhereQuestion } from "./questions";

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

const buildLabel = (busy: boolean, hasPlan: boolean) => (busy ? "Building your plan" : hasPlan ? "Update plan" : "Build today's plan");

export function ProfileForm({ form, busy, locating, hasPlan, onChange, onLocate, onSubmit }: Props) {
  const id = useId();
  const cityRef = useRef<HTMLInputElement>(null);
  const [cityMissing, setCityMissing] = useState(false);
  const [where, people, outside, home] = answerSummaries(form);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (form.coords || form.city.trim()) return onSubmit();
    // The city lives in a collapsible bar: open it and point at the field instead of failing silently.
    const bar = e.currentTarget.querySelector("details");
    if (bar) bar.open = true;
    setCityMissing(true);
    cityRef.current?.focus();
  };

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
        onCityEdit={() => setCityMissing(false)}
        locating={locating}
        onLocate={onLocate}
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
