// @vitest-environment jsdom
/** The app shell's hooks: form updates and device location, the plan request lifecycle, and navigation focus. */
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { usePlan } from "@/components/app/usePlan";
import { useProfile } from "@/components/app/useProfile";
import { useShell } from "@/components/app/useShell";
import { INITIAL_FORM } from "@/components/formState";

type Position = { coords: { latitude: number; longitude: number } };
const PLAN = { aqi: { value: 223, category: { level: 3 } } };

/** Installs a fake geolocation that succeeds with the position, or fails when given null. */
function fakeGeolocation(position: Position | null) {
  const getCurrentPosition = vi.fn((ok: (p: Position) => void, fail: () => void) => (position ? ok(position) : fail()));
  Object.defineProperty(navigator, "geolocation", { value: { getCurrentPosition }, configurable: true });
  return getCurrentPosition;
}

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "geolocation");
});

describe("useProfile", () => {
  it("applies patches without losing the rest of the form", () => {
    const { result } = renderHook(() => useProfile());
    act(() => result.current.update({ city: "Pune" }));
    expect(result.current.form).toEqual({ ...INITIAL_FORM, city: "Pune" });
  });

  it("rounds a shared location to about 1 km before it enters the form", () => {
    fakeGeolocation({ coords: { latitude: 28.613939, longitude: 77.209023 } });
    const { result } = renderHook(() => useProfile());
    act(() => result.current.locate());
    expect(result.current.form.coords).toEqual({ lat: 28.61, lon: 77.21 });
    expect(result.current.locating).toBe(false);
  });

  it("asks for the city when location is refused", () => {
    fakeGeolocation(null);
    const { result } = renderHook(() => useProfile());
    act(() => result.current.locate());
    expect(result.current.locationError).toBe("Location was not shared. Type your city instead.");
    expect(result.current.form.coords).toBeNull();
  });

  it("says so when the browser has no location support", () => {
    const { result } = renderHook(() => useProfile());
    act(() => result.current.locate());
    expect(result.current.locationError).toBe("Your browser can't share location. Type your city instead.");
  });
});

describe("usePlan", () => {
  it("goes from loading to done and keeps today's band for the background", async () => {
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(PLAN))));
    const { result } = renderHook(() => usePlan());
    expect(result.current.status.kind).toBe("idle");
    await act(() => result.current.build(INITIAL_FORM));
    expect(result.current.status).toEqual({ kind: "done", plan: PLAN });
    expect(result.current.airLevel).toBe(3);
  });

  it("shows the API's message on failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ error: { message: "Too many requests." } }), { status: 429 })),
    );
    const { result } = renderHook(() => usePlan());
    await act(() => result.current.build(INITIAL_FORM));
    expect(result.current.status).toEqual({ kind: "error", message: "Too many requests." });
  });

  it("drops a stale answer when a newer request replaced it", async () => {
    // The first request hangs until aborted; the second answers at once.
    const hangs = vi.fn<typeof fetch>(
      (_url, init) => new Promise((_resolve, reject) => init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")))),
    );
    vi.stubGlobal("fetch", hangs);
    const { result } = renderHook(() => usePlan());
    let first: Promise<void> = Promise.resolve();
    act(() => {
      first = result.current.build(INITIAL_FORM);
    });
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(PLAN))));
    await act(() => result.current.build({ ...INITIAL_FORM, city: "Pune" }));
    await act(() => first);
    expect(hangs.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
    expect(result.current.status).toEqual({ kind: "done", plan: PLAN });
  });
});

describe("useShell", () => {
  it("opens a section and moves focus to the content", () => {
    vi.stubGlobal("scrollTo", vi.fn());
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      cb(0);
      return 0;
    });
    const { result } = renderHook(() => useShell());
    const content = document.createElement("div");
    content.tabIndex = -1;
    document.body.append(content);
    result.current.contentRef.current = content;
    act(() => result.current.open("home"));
    expect(result.current.section).toBe("home");
    expect(document.activeElement).toBe(content);
    act(() => result.current.setDrawerOpen(true));
    act(() => result.current.restart());
    expect(result.current.section).toBe("today");
    expect(result.current.drawerOpen).toBe(false);
  });
});
