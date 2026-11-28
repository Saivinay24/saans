"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { PlanView } from "@/components/PlanView";
import { ProfileForm } from "@/components/ProfileForm";
import { INITIAL_FORM, summarize, toRequest, type FormState } from "@/components/formState";
import type { PlanResponse } from "@/lib/services/planService";

type Status = { kind: "idle" } | { kind: "loading" } | { kind: "error"; message: string } | { kind: "done"; plan: PlanResponse };

const LOCATION_TIMEOUT_MS = 10_000;
/** Two decimals is about 1 km: enough for air quality, less precise than the device location. */
const COORD_DECIMALS = 2;

interface Props {
  /** Brand and title, shown at the top of the form panel. */
  readonly intro: ReactNode;
  /** Data-source note, shown under the form. */
  readonly note: ReactNode;
}

/**
 * Owns form state and the request lifecycle; announces progress to screen readers.
 * On phones the plan takes over the screen once it is ready ("plan" view) and the summary bar leads back to the form.
 * On wide screens both panes stay visible side by side.
 */
export function Assistant({ intro, note }: Props) {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [view, setView] = useState<"form" | "plan">("form");
  const resultRef = useRef<HTMLDivElement>(null);
  const inFlight = useRef<AbortController | null>(null);

  const update = useCallback((patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch })), []);

  const locate = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setLocationError("Your browser can't share location. Type your city instead.");
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const round = (n: number) => Number(n.toFixed(COORD_DECIMALS));
        update({ coords: { lat: round(coords.latitude), lon: round(coords.longitude) } });
        setLocating(false);
      },
      () => {
        setLocationError("Location was not shared. Type your city instead.");
        setLocating(false);
      },
      { timeout: LOCATION_TIMEOUT_MS, maximumAge: 600_000 },
    );
  }, [update]);

  const submit = useCallback(async () => {
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;
    setStatus({ kind: "loading" });
    setView("plan");
    window.scrollTo({ top: 0 });
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(toRequest(form)),
        signal: controller.signal,
      });
      const data: unknown = await res.json();
      if (!res.ok) {
        const message = (data as { error?: { message?: string } }).error?.message ?? "Could not build the plan. Please try again.";
        setStatus({ kind: "error", message });
        return;
      }
      setStatus({ kind: "done", plan: data as PlanResponse });
      requestAnimationFrame(() => resultRef.current?.focus());
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setStatus({ kind: "error", message: "No connection. Check your internet and try again." });
    }
  }, [form]);

  const editDetails = useCallback(() => {
    setView("form");
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <div className="workspace" data-view={view}>
      <div className="panel">
        {intro}
        <ProfileForm form={form} busy={status.kind === "loading"} locating={locating} onChange={update} onLocate={locate} onSubmit={submit} />
        {locationError && (
          <p className="inline-error" role="alert">
            {locationError}
          </p>
        )}
        {note}
      </div>
      <div className="result" ref={resultRef} tabIndex={-1} aria-busy={status.kind === "loading"}>
        {status.kind !== "idle" && (
          <div className="summary-bar">
            <p>{summarize(form)}</p>
            <button type="button" className="ghost" onClick={editDetails}>
              Edit details
            </button>
          </div>
        )}
        <p className="visually-hidden" role="status" aria-live="polite">
          {status.kind === "loading" ? "Building your plan" : status.kind === "done" ? "Your plan is ready" : ""}
        </p>
        {status.kind === "idle" && (
          <div className="empty">
            <h2>Your plan appears here</h2>
            <p>Tell us your city and who is at home. You get three things back:</p>
            <ul>
              <li>today&rsquo;s air and the cleanest hour to step out</li>
              <li>what to change at home, and how much each change helps</li>
              <li>a cleaner commute, with the CO2 you save each week</li>
            </ul>
          </div>
        )}
        {status.kind === "loading" && (
          <div className="loading" aria-hidden="true">
            <div className="sk sk-num" />
            <div className="sk sk-ribbon" />
            <p>Reading live air data for {form.coords ? "your location" : form.city || "your city"}</p>
            <div className="sk sk-line" />
            <div className="sk sk-line short" />
          </div>
        )}
        {status.kind === "error" && (
          <div className="error" role="alert">
            <h2>We couldn&rsquo;t build the plan</h2>
            <p>{status.message}</p>
          </div>
        )}
        {status.kind === "done" && <PlanView plan={status.plan} />}
      </div>
    </div>
  );
}
