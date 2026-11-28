/**
 * The profile hook: patches keep the rest of the form, a shared location is rounded to about 1 km,
 * and a refused or missing location asks for the city instead.
 * @vitest-environment jsdom
 */
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useProfile } from "@/components/app/useProfile";
import { INITIAL_FORM } from "@/components/formState";

type Position = { coords: { latitude: number; longitude: number } };

/** Installs a fake geolocation that succeeds with the position, or fails when given null. */
function fakeGeolocation(position: Position | null) {
  const getCurrentPosition = vi.fn((ok: (p: Position) => void, fail: () => void) =>
    position ? ok(position) : fail(),
  );
  Object.defineProperty(navigator, "geolocation", {
    value: { getCurrentPosition },
    configurable: true,
  });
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
    expect(result.current.locationError).toBe(
      "Your browser can't share location. Type your city instead.",
    );
  });
});
