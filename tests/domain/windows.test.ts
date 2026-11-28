/** Time windows: upcoming waking hours, the cleanest and dirtiest stretches, and midnight rollover. */
import { describe, expect, it } from "vitest";
import {
  candidateWindows,
  formatHour,
  hourNumbers,
  pickWindows,
  upcoming,
} from "@/lib/domain/windows";
import { hourly, winterCurve } from "../helpers/fixtures";

describe("upcoming", () => {
  it("starts at the current hour and covers 24 hours", () => {
    const points = upcoming(hourly(winterCurve), "2026-11-28T06:30");
    expect(points).toHaveLength(24);
    expect(points[0]?.time).toBe("2026-11-28T06:00");
  });

  it("returns nothing when the forecast is stale", () => {
    expect(upcoming(hourly(winterCurve), "2026-12-05T00:00")).toEqual([]);
  });
});

describe("candidateWindows", () => {
  it("only proposes waking-hour windows (6 AM to 10 PM)", () => {
    const windows = candidateWindows(upcoming(hourly(winterCurve), "2026-11-28T00:00"), 1);
    expect(windows.every((w) => w.startHour >= 6 && w.startHour + 1 <= 22)).toBe(true);
  });

  it("averages multi-hour windows", () => {
    const points = hourly((i) => (i === 10 ? 100 : 200));
    const w = candidateWindows(points, 2).find((c) => c.start === "2026-11-28T10:00");
    expect(w?.meanPm25).toBe(150);
    expect(w?.end).toBe("2026-11-28T12:00");
  });
});

describe("pickWindows", () => {
  it("finds the cleanest afternoon and the dirtiest evening", () => {
    const pick = pickWindows(upcoming(hourly(winterCurve), "2026-11-28T06:00"), 1);
    expect(pick?.best).toMatchObject({ startHour: 13, meanPm25: 90 });
    expect(pick?.worst).toMatchObject({ startHour: 19, meanPm25: 260 });
  });

  it("returns null without a waking window", () => {
    expect(pickWindows(hourly(winterCurve).slice(0, 4), 1)).toBeNull();
  });

  it("keeps windows ending by 10 PM and skips the night across midnight", () => {
    const points = hourly(winterCurve).slice(20, 32);
    expect(candidateWindows(points, 1).map((w) => w.startHour)).toEqual([20, 21, 6, 7]);
    expect(candidateWindows(points, 2).map((w) => w.startHour)).toEqual([20, 6]);
  });
});

describe("hour formatting", () => {
  it("formats 12-hour times", () => {
    expect([0, 7, 12, 15, 23].map(formatHour)).toEqual(["12 AM", "7 AM", "12 PM", "3 PM", "11 PM"]);
  });

  it("lists both 24 h and 12 h spellings for grounding", () => {
    expect(hourNumbers(15)).toEqual([15, 3]);
    expect(hourNumbers(0)).toEqual([0, 12]);
  });
});
