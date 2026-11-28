/**
 * The app state in one hook: asking for a plan sends the view back to Today, closes the drawer and
 * starts the request for the form as it stands.
 * @vitest-environment jsdom
 */
import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useAssistant } from "@/components/app/useAssistant";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("returns to Today, closes the drawer and requests the plan for the current form", () => {
  const fetchPlan = vi.fn<typeof fetch>(() => new Promise<Response>(() => undefined));
  vi.stubGlobal("fetch", fetchPlan);
  const { result } = renderHook(() => useAssistant());
  act(() => {
    result.current.shell.open("home");
    result.current.shell.setDrawerOpen(true);
    result.current.profile.update({ city: "Lucknow" });
  });
  act(() => result.current.submit());
  expect(result.current.shell.section).toBe("today");
  expect(result.current.shell.drawerOpen).toBe(false);
  expect(result.current.status.kind).toBe("loading");
  const body = fetchPlan.mock.calls[0]?.[1]?.body;
  expect(typeof body === "string" && body.includes('"city":"Lucknow"')).toBe(true);
});
