/** Forecast windows: the cleanest and dirtiest waking hours for an activity, from hourly PM2.5. */
import { FORECAST_HORIZON_HOURS, WAKING_HOUR_END, WAKING_HOUR_START } from "@/lib/constants";

/** One forecast hour. `time` is local wall-clock ISO without offset, e.g. "2026-11-28T07:00". */
export interface HourlyPoint {
  readonly time: string;
  readonly pm25: number;
  readonly pm10: number;
}

export interface TimeWindow {
  readonly start: string;
  /** Exclusive end, local ISO. */
  readonly end: string;
  readonly startHour: number;
  readonly endHour: number;
  readonly meanPm25: number;
}

/** Local hour (0-23) of a wall-clock ISO string, without timezone conversion. */
export function hourOf(isoLocal: string): number {
  return Number(isoLocal.slice(11, 13));
}

/** Forecast points from the current hour up to the horizon, in order. */
export function upcoming(
  points: readonly HourlyPoint[],
  nowLocal: string,
  horizon = FORECAST_HORIZON_HOURS,
): HourlyPoint[] {
  const currentHour = nowLocal.slice(0, 13);
  const startIndex = points.findIndex((p) => p.time.slice(0, 13) >= currentHour);
  return startIndex < 0 ? [] : points.slice(startIndex, startIndex + horizon);
}

function addHour(isoLocal: string): string {
  const [datePart = "", timePart = "00:00"] = isoLocal.split("T");
  const date = new Date(`${datePart}T${timePart}:00Z`);
  date.setUTCHours(date.getUTCHours() + 1);
  return date.toISOString().slice(0, 16);
}

function isWaking(hour: number, durationHours: number): boolean {
  return hour >= WAKING_HOUR_START && hour + durationHours <= WAKING_HOUR_END;
}

/**
 * Every contiguous waking-hours window of `durationHours` in the forecast, with its mean PM2.5.
 * Sliding sum, O(n).
 */
export function candidateWindows(
  points: readonly HourlyPoint[],
  durationHours: number,
): TimeWindow[] {
  const windows: TimeWindow[] = [];
  let sum = 0;
  points.forEach((last, i) => {
    sum += last.pm25;
    // The hour leaving the window, and the window's first hour; both absent until the window has filled.
    const leaving = points[i - durationHours];
    if (leaving) sum -= leaving.pm25;
    const first = points[i - durationHours + 1];
    if (!first) return;
    const startHour = hourOf(first.time);
    if (!isWaking(startHour, durationHours)) return;
    const end = addHour(last.time);
    windows.push({
      start: first.time,
      end,
      startHour,
      endHour: hourOf(end),
      meanPm25: Math.round(sum / durationHours),
    });
  });
  return windows;
}

export interface WindowPick {
  readonly best: TimeWindow;
  readonly worst: TimeWindow;
}

/** Cleanest and dirtiest waking windows; null when the forecast has no waking window left. Ties keep the earlier window. */
export function pickWindows(
  points: readonly HourlyPoint[],
  durationHours: number,
): WindowPick | null {
  const windows = candidateWindows(points, durationHours);
  const [first] = windows;
  if (!first) return null;
  let best = first;
  let worst = best;
  for (const w of windows) {
    if (w.meanPm25 < best.meanPm25) best = w;
    if (w.meanPm25 > worst.meanPm25) worst = w;
  }
  return { best, worst };
}

/** "7 AM", "12 PM": the format used in every fact so the verifier can match hours. */
export function formatHour(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  const suffix = h < 12 ? "AM" : "PM";
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return `${twelve} ${suffix}`;
}

/** Both hour spellings (24 h and 12 h) so an AI writing "19:00" or "7 PM" is still grounded. */
export function hourNumbers(hour: number): number[] {
  const h = ((hour % 24) + 24) % 24;
  return [h, h % 12 === 0 ? 12 : h % 12];
}
