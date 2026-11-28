/** Impact arithmetic behind every recommendation: inhaled dose, indoor PM2.5, commute CO2 and percentage saved. */
import {
  CO2_KG_PER_PASSENGER_KM,
  HEPA_REDUCTION,
  INDOOR_OUTDOOR_RATIO_CLOSED,
  WEEKS_PER_YEAR,
} from "@/lib/constants";
import type { CommuteMode } from "@/lib/schemas";

/** PM2.5 mass inhaled, µg = concentration (µg/m³) x breathing rate (m³/h) x hours. */
export function inhaledDoseUg(pm25: number, breathingRateM3PerHour: number, hours: number): number {
  return Math.max(0, pm25) * breathingRateM3PerHour * hours;
}

/** Whole-number percentage drop from `from` to `to`; 0 when nothing is saved. */
export function percentReduction(from: number, to: number): number {
  if (from <= 0 || to >= from) return 0;
  return Math.round(((from - to) / from) * 100);
}

/** Estimated indoor PM2.5 for a closed home, with or without a correctly sized HEPA purifier. */
export function estimatedIndoorPm25(outdoorPm25: number, withPurifier: boolean): number {
  const closed = outdoorPm25 * INDOOR_OUTDOOR_RATIO_CLOSED;
  return Math.round(withPurifier ? closed * (1 - HEPA_REDUCTION) : closed);
}

/** kg CO2 per week for one person's commute. */
export function weeklyCommuteCo2Kg(
  mode: CommuteMode,
  kmPerDay: number,
  daysPerWeek: number,
): number {
  if (mode === "none") return 0;
  return CO2_KG_PER_PASSENGER_KM[mode] * kmPerDay * daysPerWeek;
}

/** A greener commute and what it saves: kilograms of CO2 per week and per year, and the percentage. */
export interface CommuteSwitch {
  readonly to: "publicTransport" | "walkOrCycle";
  readonly label: string;
  readonly weeklyKgSaved: number;
  readonly yearlyKgSaved: number;
  readonly percentSaved: number;
}

/** Modes a switch is suggested for. */
const PRIVATE_MODES: readonly CommuteMode[] = ["car", "twoWheeler", "autoRickshaw"];

/** One-way trips (km) a healthy adult can reasonably walk or cycle. */
const ACTIVE_TRAVEL_MAX_KM_ONE_WAY = 3;

/**
 * Lowest-carbon realistic switch for a private-vehicle commute: walk or cycle for short trips,
 * otherwise metro or bus. Public transport is costed at the bus factor, the higher of the two,
 * so the saving is never overstated in cities without a metro.
 * Returns null when the commute is already low-emission or absent.
 */
export function bestCommuteSwitch(
  mode: CommuteMode,
  kmPerDay: number,
  daysPerWeek: number,
): CommuteSwitch | null {
  if (!PRIVATE_MODES.includes(mode) || kmPerDay <= 0 || daysPerWeek <= 0) return null;
  const current = weeklyCommuteCo2Kg(mode, kmPerDay, daysPerWeek);
  const active = kmPerDay / 2 <= ACTIVE_TRAVEL_MAX_KM_ONE_WAY;
  const switched = active ? 0 : weeklyCommuteCo2Kg("bus", kmPerDay, daysPerWeek);
  return {
    to: active ? "walkOrCycle" : "publicTransport",
    label: active ? "walking or cycling" : "metro or bus",
    weeklyKgSaved: round1(current - switched),
    yearlyKgSaved: Math.round((current - switched) * WEEKS_PER_YEAR),
    percentSaved: percentReduction(current, switched),
  };
}

/** Rounded to one decimal place, for kilogram figures. */
function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
