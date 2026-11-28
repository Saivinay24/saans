/** India's National AQI (CPCB 2014): sub-indices by linear interpolation, the six bands and their health statements. */
import { AQI_MAX, PM10_BREAKPOINTS, PM25_BREAKPOINTS, type AqiBreakpoint } from "@/lib/constants";

/** The two pollutants the index is computed from. */
export type Pollutant = "pm25" | "pm10";

/** One CPCB band: its level, name, upper index, colour and health statement. */
export interface AqiCategory {
  /** 0 (Good) to 5 (Severe); used for ordering and risk escalation. */
  readonly level: number;
  readonly label: string;
  readonly maxIndex: number;
  /** CPCB colour for the band. */
  readonly color: string;
  /** CPCB health statement for the band. */
  readonly healthImpact: string;
}

/** The top band; anything above its range still reads as Severe. */
const SEVERE: AqiCategory = {
  level: 5,
  label: "Severe",
  maxIndex: AQI_MAX,
  color: "#7e0023",
  healthImpact: "Affects healthy people and seriously impacts those with existing diseases.",
};

/** CPCB categories in ascending order. Source: CPCB National AQI (2014), Table 1. */
export const AQI_CATEGORIES: readonly AqiCategory[] = [
  { level: 0, label: "Good", maxIndex: 50, color: "#00b050", healthImpact: "Minimal impact." },
  {
    level: 1,
    label: "Satisfactory",
    maxIndex: 100,
    color: "#92d050",
    healthImpact: "Minor breathing discomfort to sensitive people.",
  },
  {
    level: 2,
    label: "Moderate",
    maxIndex: 200,
    color: "#e6b800",
    healthImpact:
      "Breathing discomfort to people with lung or heart disease, children and older adults.",
  },
  {
    level: 3,
    label: "Poor",
    maxIndex: 300,
    color: "#ff8c00",
    healthImpact: "Breathing discomfort to most people on prolonged exposure.",
  },
  {
    level: 4,
    label: "Very Poor",
    maxIndex: 400,
    color: "#e60000",
    healthImpact: "Respiratory illness on prolonged exposure.",
  },
  SEVERE,
];

/**
 * Linear interpolation of a concentration onto the CPCB index scale.
 * Negative or non-finite input is treated as 0; concentrations above the top band cap at 500.
 */
export function subIndex(concentration: number, breakpoints: readonly AqiBreakpoint[]): number {
  const c = Number.isFinite(concentration) ? Math.max(0, concentration) : 0;
  for (const bp of breakpoints) {
    if (c <= bp.concHigh) {
      const ratio = (c - bp.concLow) / (bp.concHigh - bp.concLow);
      return Math.round(bp.indexLow + ratio * (bp.indexHigh - bp.indexLow));
    }
  }
  return AQI_MAX;
}

/** Category for an index value. */
export function categoryFor(index: number): AqiCategory {
  const found = AQI_CATEGORIES.find((c) => index <= c.maxIndex);
  return found ?? SEVERE;
}

/** Today's index: its value, the pollutant that set it, and its band. */
export interface AqiResult {
  readonly value: number;
  readonly dominant: Pollutant;
  readonly category: AqiCategory;
}

/**
 * India National AQI from PM2.5 and PM10: the higher sub-index wins (CPCB method).
 * Applied to hourly model values it is indicative, not the official 24 h figure (stated in the UI).
 */
export function nationalAqi(pm25: number, pm10: number): AqiResult {
  const i25 = subIndex(pm25, PM25_BREAKPOINTS);
  const i10 = subIndex(pm10, PM10_BREAKPOINTS);
  const value = Math.max(i25, i10);
  return { value, dominant: i25 >= i10 ? "pm25" : "pm10", category: categoryFor(value) };
}
