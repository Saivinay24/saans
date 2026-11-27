"use client";

import { useCallback, useRef, useState } from "react";
import { PlanView } from "@/components/PlanView";
import { ProfileForm } from "@/components/ProfileForm";
import { INITIAL_FORM, toRequest, type FormState } from "@/components/formState";
import type { PlanResponse } from "@/lib/services/planService";

type Status = { kind: "idle" } | { kind: "loading" } | { kind: "error"; message: string } | { kind: "done"; plan: PlanResponse };

const LOCATION_TIMEOUT_MS = 10_000;
/** Two decimals is about 1 km: enough for air quality, less precise than the device location. */
const COORD_DECIMALS = 2;

/** Owns form state and the request lifecycle; announces progress to screen readers. */
export function Assistant() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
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

  return (
    <div className="workspace">
      <div className="panel">
        <ProfileForm form={form} busy={status.kind === "loading"} locating={locating} onChange={update} onLocate={locate} onSubmit={submit} />
        {locationError && (
          <p className="inline-error" role="alert">
            {locationError}
          </p>
        )}
      </div>
      <div className="result" ref={resultRef} tabIndex={-1} aria-busy={status.kind === "loading"}>
        <p className="visually-hidden" role="status" aria-live="polite">
          {status.kind === "loading" ? "Building your plan" : status.kind === "done" ? "Your plan is ready" : ""}
        </p>
        {status.kind === "idle" && (
          <div className="empty">
            <h2>Your plan appears here</h2>
            <p>Tell us your city and who is at home. We will find today&rsquo;s cleanest hours and the changes that cut your family&rsquo;s exposure the most.</p>
          </div>
        )}
        {status.kind === "loading" && (
          <div className="empty" aria-hidden="true">
            <div className="haze" />
            <p>Reading live air data for {form.coords ? "your location" : form.city || "your city"}</p>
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
