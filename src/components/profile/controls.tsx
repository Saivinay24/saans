/** Small native controls the profile questions are built from. Every control has a visible label. */
import type { ReactNode } from "react";
import type { Option } from "./options";
import { QUESTIONS } from "./options";

interface SelectProps<T extends string> {
  readonly id: string;
  readonly label: string;
  readonly value: T;
  readonly options: ReadonlyArray<Option<T>>;
  readonly onPick: (value: T) => void;
}

/** A labelled native select. The picked value is looked up in the options, so it is always a valid T. */
export function Select<T extends string>({ id, label, value, options, onPick }: SelectProps<T>) {
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <span className="select">
        <select
          id={id}
          value={value}
          onChange={(e) => {
            const picked = options.find((o) => o.value === e.target.value);
            if (picked) onPick(picked.value);
          }}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </span>
    </>
  );
}

/** A checkbox styled as a chip; the whole chip is the label, so it is one large target. */
export function Chip({
  checked,
  label,
  onToggle,
}: {
  readonly checked: boolean;
  readonly label: string;
  readonly onToggle: (on: boolean) => void;
}) {
  return (
    <label className="chip">
      <input type="checkbox" checked={checked} onChange={(e) => onToggle(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

/** One collapsible question. Native <details>, so it is keyboard and screen-reader friendly without script. */
export function Question({
  index,
  answer,
  children,
}: {
  readonly index: number;
  readonly answer: string;
  readonly children: ReactNode;
}) {
  return (
    <details className="question" name="profile" open={index === 0}>
      <summary>
        <span className="q-text">
          <span className="q-title">{QUESTIONS[index]}</span>
          <span className="q-answer">{answer}</span>
        </span>
        <span className="q-chevron" aria-hidden="true" />
      </summary>
      <fieldset>
        <legend className="visually-hidden">{QUESTIONS[index]}</legend>
        {children}
      </fieldset>
    </details>
  );
}
