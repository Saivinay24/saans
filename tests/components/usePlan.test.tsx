/**
 * The plan request lifecycle: loading to done (keeping today's band for the backdrop), the API's message on
 * failure, and a stale answer dropped when a newer request replaced it.
 * @vitest-environment jsdom
 */
import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { usePlan } from "@/components/app/usePlan";
import { INITIAL_FORM } from "@/components/formState";

const PLAN = { aqi: { value: 223, category: { level: 3 } } };

afterEach(() => {
  vi.unstubAllGlobals();
});

it("goes from loading to done and keeps today's band for the background", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(PLAN))),
  );
  const { result } = renderHook(() => usePlan());
  expect(result.current.status.kind).toBe("idle");
  await act(() => result.current.build(INITIAL_FORM));
  expect(result.current.status).toEqual({ kind: "done", plan: PLAN });
  expect(result.current.airLevel).toBe(3);
});

it("shows the API's message on failure", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(JSON.stringify({ error: { message: "Too many requests." } }), { status: 429 }),
      ),
  );
  const { result } = renderHook(() => usePlan());
  await act(() => result.current.build(INITIAL_FORM));
  expect(result.current.status).toEqual({ kind: "error", message: "Too many requests." });
});

it("drops a stale answer when a newer request replaced it", async () => {
  // The first request hangs until aborted; the second answers at once.
  const hangs = vi.fn<typeof fetch>(
    (_url, init) =>
      new Promise((_resolve, reject) =>
        init?.signal?.addEventListener("abort", () =>
          reject(new DOMException("aborted", "AbortError")),
        ),
      ),
  );
  vi.stubGlobal("fetch", hangs);
  const { result } = renderHook(() => usePlan());
  let first: Promise<void> = Promise.resolve();
  act(() => {
    first = result.current.build(INITIAL_FORM);
  });
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(PLAN))),
  );
  await act(() => result.current.build({ ...INITIAL_FORM, city: "Pune" }));
  await act(() => first);
  expect(hangs.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  expect(result.current.status).toEqual({ kind: "done", plan: PLAN });
});
