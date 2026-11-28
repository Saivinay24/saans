"use client";

/** The plan request lifecycle: idle, loading, error or done. A new request aborts the one in flight. */
import { useCallback, useRef, useState } from "react";
import type { FormState } from "@/components/formState";
import type { PlanResponse } from "@/lib/services/planService";
import { requestPlan } from "./planClient";

export type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "done"; plan: PlanResponse };

export function usePlan() {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  /** Today's CPCB band for the background smog. Kept while an update loads so the haze does not flicker off. */
  const [airLevel, setAirLevel] = useState<number | null>(null);
  const inFlight = useRef<AbortController | null>(null);

  const build = useCallback(async (form: FormState) => {
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;
    setStatus({ kind: "loading" });
    const result = await requestPlan(form, controller.signal);
    if (!result) return;
    if (result.ok) {
      setAirLevel(result.plan.aqi.category.level);
      setStatus({ kind: "done", plan: result.plan });
    } else setStatus({ kind: "error", message: result.message });
  }, []);

  return { status, airLevel, build };
}
