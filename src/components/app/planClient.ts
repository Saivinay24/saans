/** Browser side of POST /api/plan: send the form, and turn every outcome into one result the UI can show. */
import { z } from "zod";
import { toRequest, type FormState } from "@/components/formState";
import type { PlanResponse } from "@/lib/services/planService";

/** Either a plan or a message to show; the UI never handles a raw response. */
export type PlanResult =
  | { readonly ok: true; readonly plan: PlanResponse }
  | { readonly ok: false; readonly message: string };

const FALLBACK = "Could not build the plan. Please try again.";
const OFFLINE = "No connection. Check your internet and try again.";
const ErrorBody = z.object({ error: z.object({ message: z.string().min(1) }) });
/** The fields the shell reads before handing the plan to the views; the server's own schema guarantees the rest. */
const PlanShape = z.looseObject({
  aqi: z.object({
    value: z.number(),
    category: z.object({ level: z.number().int().min(0).max(5) }),
  }),
});

const isPlan = (data: unknown): data is PlanResponse => PlanShape.safeParse(data).success;

/** The message to show for a failed request: the API's own words when it sent any. */
export function errorMessage(data: unknown): string {
  const parsed = ErrorBody.safeParse(data);
  return parsed.success ? parsed.data.error.message : FALLBACK;
}

/** Requests a plan. Resolves to null when the request was aborted because a newer one replaced it. */
export async function requestPlan(
  form: FormState,
  signal: AbortSignal,
  fetchImpl: typeof fetch = fetch,
): Promise<PlanResult | null> {
  try {
    const res = await fetchImpl("/api/plan", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(toRequest(form)),
      signal,
    });
    const data: unknown = await res.json();
    if (res.ok && isPlan(data)) return { ok: true, plan: data };
    return { ok: false, message: errorMessage(data) };
  } catch {
    return signal.aborted ? null : { ok: false, message: OFFLINE };
  }
}
