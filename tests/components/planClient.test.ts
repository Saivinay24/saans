/** The browser's plan request: every outcome becomes something the UI can show, and nothing is trusted unchecked. */
import { describe, expect, it, vi } from "vitest";
import { errorMessage, requestPlan } from "@/components/app/planClient";
import { INITIAL_FORM } from "@/components/formState";

const respond = (status: number, body: unknown) => vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(body), { status }));
const signal = () => new AbortController().signal;
const PLAN = { aqi: { value: 223, category: { level: 3 } }, headline: "Stay in till noon" };

describe("requestPlan", () => {
  it("posts the form as a validated plan request and returns the plan", async () => {
    const fetchImpl = respond(200, PLAN);
    const result = await requestPlan(INITIAL_FORM, signal(), fetchImpl);
    expect(result).toEqual({ ok: true, plan: PLAN });
    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe("/api/plan");
    expect(JSON.parse(typeof init?.body === "string" ? init.body : "")).toMatchObject({ location: { city: "Delhi" }, language: "en" });
  });

  it("shows the API's own error message", async () => {
    expect(await requestPlan(INITIAL_FORM, signal(), respond(400, { error: { message: "We could not find that city." } }))).toEqual({
      ok: false,
      message: "We could not find that city.",
    });
  });

  it("rejects a success response that is not a plan instead of rendering it", async () => {
    const result = await requestPlan(INITIAL_FORM, signal(), respond(200, { aqi: { value: "high" } }));
    expect(result).toEqual({ ok: false, message: "Could not build the plan. Please try again." });
  });

  it("says the connection failed when the network does", async () => {
    const result = await requestPlan(INITIAL_FORM, signal(), vi.fn<typeof fetch>().mockRejectedValue(new TypeError("Failed to fetch")));
    expect(result).toEqual({ ok: false, message: "No connection. Check your internet and try again." });
  });

  it("stays silent when a newer request aborted this one", async () => {
    const controller = new AbortController();
    controller.abort();
    const fetchImpl = vi.fn<typeof fetch>().mockRejectedValue(new DOMException("aborted", "AbortError"));
    expect(await requestPlan(INITIAL_FORM, controller.signal, fetchImpl)).toBeNull();
  });
});

describe("errorMessage", () => {
  it("falls back to a generic message for anything that is not an API error", () => {
    expect(errorMessage(null)).toBe("Could not build the plan. Please try again.");
    expect(errorMessage({ error: { message: "" } })).toBe("Could not build the plan. Please try again.");
  });
});
