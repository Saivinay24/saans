/**
 * Navigation: opening a section moves focus to the content, and building again returns to Today with the drawer shut.
 * @vitest-environment jsdom
 */
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useShell } from "@/components/app/useShell";

afterEach(() => {
  vi.unstubAllGlobals();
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
