/** What the content column shows before and while a plan builds, or when it fails. */
import type { Status } from "./usePlan";

/** The polite live region: announces loading and readiness without moving focus twice. */
export function StatusAnnouncer({ status }: { readonly status: Status }) {
  const text =
    status.kind === "loading"
      ? "Building your plan"
      : status.kind === "done"
        ? "Your plan is ready"
        : "";
  return (
    <p className="visually-hidden" role="status" aria-live="polite">
      {text}
    </p>
  );
}

/** The first screen: the page heading and what the plan will give the family. */
export function Welcome() {
  return (
    <div className="welcome">
      <h1>Plan your family&rsquo;s day around the smog.</h1>
      <p className="lede">
        Tell us where you are and who is at home. You get today&rsquo;s cleanest hours, what to fix
        at home, and how much each step helps.
      </p>
    </div>
  );
}

/** The haze shown while live air data loads, naming the place. Hidden from screen readers; the announcer speaks instead. */
export function Loading({ place }: { readonly place: string }) {
  return (
    <div className="empty" aria-hidden="true">
      <div className="haze" />
      <p>Reading live air data for {place}</p>
    </div>
  );
}

/** The error panel, announced as an alert, with the reason in plain words. */
export function Failure({ message }: { readonly message: string }) {
  return (
    <div className="error" role="alert">
      <h2>We couldn&rsquo;t build the plan</h2>
      <p>{message}</p>
    </div>
  );
}

/** Data sources and the medical disclaimer, shown under the form once a plan has been asked for. */
export function SourcesNote() {
  return (
    <footer className="footer data-card">
      <p>
        Air data: Open-Meteo (Copernicus CAMS model). Index: CPCB National AQI, applied to hourly
        values as a guide. Plans are written by Gemini and every number is checked against the
        computed facts. Not medical advice.
      </p>
    </footer>
  );
}
