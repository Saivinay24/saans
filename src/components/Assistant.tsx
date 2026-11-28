"use client";

import { useCallback, useRef, useState } from "react";
import {
  availableSections,
  PlanView,
  type SectionId,
} from "@/components/PlanView";
import { LAST_STEP, ProfileForm } from "@/components/ProfileForm";
import {
  INITIAL_FORM,
  summarize,
  toRequest,
  type FormState,
} from "@/components/formState";
import type { PlanResponse } from "@/lib/services/planService";

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "done"; plan: PlanResponse };

const LOCATION_TIMEOUT_MS = 10_000;
/** Two decimals is about 1 km: enough for air quality, less precise than the device location. */
const COORD_DECIMALS = 2;

/**
 * The whole app: a top bar with the section menu, a guided setup (one step at a time),
 * then the plan opened on Today. "Edit details" goes back to setup with every answer kept.
 */
export function Assistant() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [stage, setStage] = useState<"setup" | "plan">("setup");
  const [step, setStep] = useState(0);
  const [section, setSection] = useState<SectionId>("today");
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const inFlight = useRef<AbortController | null>(null);

  const update = useCallback(
    (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch })),
    [],
  );

  /** Moves focus to the new content so keyboard and screen-reader users land on what changed. */
  const focusContent = useCallback(() => {
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => contentRef.current?.focus());
  }, []);

  const locate = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setLocationError(
        "Your browser can't share location. Type your city instead.",
      );
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const round = (n: number) => Number(n.toFixed(COORD_DECIMALS));
        update({
          coords: { lat: round(coords.latitude), lon: round(coords.longitude) },
        });
        setLocating(false);
      },
      () => {
        setLocationError("Location was not shared. Type your city instead.");
        setLocating(false);
      },
      { timeout: LOCATION_TIMEOUT_MS, maximumAge: 600_000 },
    );
  }, [update]);

  const build = useCallback(async () => {
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;
    setStatus({ kind: "loading" });
    setStage("plan");
    setSection("today");
    focusContent();
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(toRequest(form)),
        signal: controller.signal,
      });
      const data: unknown = await res.json();
      if (!res.ok) {
        const message =
          (data as { error?: { message?: string } }).error?.message ??
          "Could not build the plan. Please try again.";
        setStatus({ kind: "error", message });
        return;
      }
      setStatus({ kind: "done", plan: data as PlanResponse });
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setStatus({
        kind: "error",
        message: "No connection. Check your internet and try again.",
      });
    }
  }, [form, focusContent]);

  const next = useCallback(() => {
    if (step < LAST_STEP) {
      setStep(step + 1);
      focusContent();
    } else {
      void build();
    }
  }, [step, build, focusContent]);

  const back = useCallback(() => {
    setStep((s) => Math.max(0, s - 1));
    focusContent();
  }, [focusContent]);

  const edit = useCallback(() => {
    setStage("setup");
    setStep(0);
    focusContent();
  }, [focusContent]);

  const open = useCallback(
    (id: SectionId) => {
      setSection(id);
      focusContent();
    },
    [focusContent],
  );

  const plan = status.kind === "done" ? status.plan : null;
  const menu = plan
    ? [
        { id: "today" as const, label: "Today" },
        ...availableSections(plan).map((s) => ({ id: s.id, label: s.label })),
      ]
    : [];

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <p className="brand" aria-label="Saans">
            saans
          </p>
          {stage === "plan" && menu.length > 0 && (
            <nav className="menu" aria-label="Plan sections">
              {menu.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-current={section === item.id ? "page" : undefined}
                  onClick={() => open(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          )}
          {stage === "plan" && (
            <button type="button" className="ghost edit" onClick={edit}>
              <span className="edit-who">{summarize(form)}</span>
              <span>Edit details</span>
            </button>
          )}
        </div>
      </header>

      <div
        className="content"
        ref={contentRef}
        tabIndex={-1}
        aria-busy={status.kind === "loading"}
      >
        <p className="visually-hidden" role="status" aria-live="polite">
          {status.kind === "loading"
            ? "Building your plan"
            : status.kind === "done" && stage === "plan"
              ? "Your plan is ready"
              : ""}
        </p>

        {stage === "setup" && (
          <section className="setup" aria-labelledby="setup-title">
            {step === 0 && (
              <div className="intro">
                <h1 id="setup-title">
                  Plan your family&rsquo;s day around the smog.
                </h1>
                <p className="lede">
                  Four quick questions. You get today&rsquo;s cleanest hours,
                  what to fix at home, and how much each step helps.
                </p>
              </div>
            )}
            {step > 0 && (
              <h1 id="setup-title" className="visually-hidden">
                Set up your plan
              </h1>
            )}
            <div className="panel">
              <ProfileForm
                step={step}
                onBack={back}
                form={form}
                busy={status.kind === "loading"}
                locating={locating}
                onChange={update}
                onLocate={locate}
                onSubmit={next}
              />
              {locationError && (
                <p className="inline-error" role="alert">
                  {locationError}
                </p>
              )}
            </div>
          </section>
        )}

        {stage === "plan" && status.kind === "loading" && (
          <div className="empty" aria-hidden="true">
            <div className="haze" />
            <p>
              Reading live air data for{" "}
              {form.coords ? "your location" : form.city || "your city"}
            </p>
          </div>
        )}
        {stage === "plan" && status.kind === "error" && (
          <div className="error" role="alert">
            <h2>We couldn&rsquo;t build the plan</h2>
            <p>{status.message}</p>
            <button type="button" className="ghost" onClick={edit}>
              Check your details
            </button>
          </div>
        )}
        {stage === "plan" && plan && (
          <PlanView plan={plan} section={section} onOpen={open} />
        )}

        {stage === "plan" && (
          <footer className="footer">
            <p>
              Air data: Open-Meteo (Copernicus CAMS model). Index: CPCB National
              AQI, applied to hourly values as a guide. Plans are written by
              Gemini and every number is checked against the computed facts. Not
              medical advice.
            </p>
          </footer>
        )}
      </div>
    </>
  );
}
