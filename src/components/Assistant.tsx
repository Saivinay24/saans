"use client";

import { useCallback, useRef, useState } from "react";
import { availableSections, PlanView, type SectionId } from "@/components/PlanView";
import { ProfileForm } from "@/components/ProfileForm";
import { SmogLayer } from "@/components/SmogLayer";
import { INITIAL_FORM, toRequest, type FormState } from "@/components/formState";
import type { PlanResponse } from "@/lib/services/planService";

type Status = { kind: "idle" } | { kind: "loading" } | { kind: "error"; message: string } | { kind: "done"; plan: PlanResponse };

const LOCATION_TIMEOUT_MS = 10_000;
/** Two decimals is about 1 km: enough for air quality, less precise than the device location. */
const COORD_DECIMALS = 2;

/**
 * The whole app. Top bar: brand in the corner, section menu once a plan exists.
 * Left: "Your details" as a floating panel of collapsible questions, always there to change.
 * On phones that panel is a drawer opened from the top bar once a plan is showing.
 */
export function Assistant() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [section, setSection] = useState<SectionId>("today");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  /** Today's CPCB band for the background smog. Kept while an update loads so the haze does not flicker off. */
  const [air, setAir] = useState<{ level: number; color: string } | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const inFlight = useRef<AbortController | null>(null);

  const update = useCallback((patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch })), []);

  /** Moves focus to the new content so keyboard and screen-reader users land on what changed. */
  const focusContent = useCallback(() => {
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => contentRef.current?.focus());
  }, []);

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

  const build = useCallback(async () => {
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;
    setStatus({ kind: "loading" });
    setSection("today");
    setDrawerOpen(false);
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
        const message = (data as { error?: { message?: string } }).error?.message ?? "Could not build the plan. Please try again.";
        setStatus({ kind: "error", message });
        return;
      }
      const ready = data as PlanResponse;
      setAir({ level: ready.aqi.category.level, color: ready.aqi.category.color });
      setStatus({ kind: "done", plan: ready });
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setStatus({ kind: "error", message: "No connection. Check your internet and try again." });
    }
  }, [form, focusContent]);

  const open = useCallback(
    (id: SectionId) => {
      setSection(id);
      focusContent();
    },
    [focusContent],
  );

  const plan = status.kind === "done" ? status.plan : null;
  const started = status.kind !== "idle";
  const menu = plan ? [{ id: "today" as const, label: "Today" }, ...availableSections(plan).map((s) => ({ id: s.id, label: s.label }))] : [];

  return (
    <>
      <SmogLayer level={air ? air.level : null} bandColor={air ? air.color : "#9aa5ab"} />
      <header className="topbar">
        <p className="brand" aria-label="Saans">
          saans
        </p>
        {menu.length > 0 && (
          <nav className="menu" aria-label="Plan sections">
            {menu.map((item) => (
              <button key={item.id} type="button" aria-current={section === item.id ? "page" : undefined} onClick={() => open(item.id)}>
                {item.label}
              </button>
            ))}
          </nav>
        )}
        {started && (
          <button type="button" className="ghost details-toggle" aria-expanded={drawerOpen} aria-controls="details-panel" onClick={() => setDrawerOpen((o) => !o)}>
            Your details
          </button>
        )}
      </header>

      <div className="layout" data-started={started} data-drawer={drawerOpen}>
        <aside id="details-panel" className="sidebar" aria-label="Your details">
          <ProfileForm form={form} busy={status.kind === "loading"} locating={locating} hasPlan={plan !== null} onChange={update} onLocate={locate} onSubmit={() => void build()} />
          {locationError && (
            <p className="inline-error" role="alert">
              {locationError}
            </p>
          )}
          {started && (
            <footer className="footer data-card">
              <p>
                Air data: Open-Meteo (Copernicus CAMS model). Index: CPCB National AQI, applied to hourly values as a guide. Plans are written by Gemini and every number is checked against the computed facts. Not medical advice.
              </p>
            </footer>
          )}
        </aside>
        {drawerOpen && <button type="button" className="scrim" aria-label="Close your details" onClick={() => setDrawerOpen(false)} />}

        <div className="content" ref={contentRef} tabIndex={-1} aria-busy={status.kind === "loading"}>
          <p className="visually-hidden" role="status" aria-live="polite">
            {status.kind === "loading" ? "Building your plan" : status.kind === "done" ? "Your plan is ready" : ""}
          </p>

          {status.kind === "idle" && (
            <div className="welcome">
              <h1>Plan your family&rsquo;s day around the smog.</h1>
              <p className="lede">Tell us where you are and who is at home. You get today&rsquo;s cleanest hours, what to fix at home, and how much each step helps.</p>
            </div>
          )}
          {started && <h1 className="visually-hidden">Your plan for today</h1>}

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
          {plan && <PlanView plan={plan} section={section} onOpen={open} />}

        </div>
      </div>
    </>
  );
}
