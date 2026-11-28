/** The "Your details" panel: the form, any location message, and the sources note once a plan is asked for. */
import type { ReactNode } from "react";
import { SourcesNote } from "./StatusViews";

interface Props {
  readonly locationError: string | null;
  readonly started: boolean;
  readonly children: ReactNode;
}

/** The labelled sidebar that holds the form, with any location error as an alert. */
export function DetailsPanel({ locationError, started, children }: Props) {
  return (
    <aside id="details-panel" className="sidebar" aria-label="Your details">
      {children}
      {locationError && (
        <p className="inline-error" role="alert">
          {locationError}
        </p>
      )}
      {started && <SourcesNote />}
    </aside>
  );
}
