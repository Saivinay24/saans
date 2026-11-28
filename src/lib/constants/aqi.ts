/** The CPCB National AQI tables: breakpoints for PM2.5 and PM10, and the index ceiling. */

/** One CPCB National AQI band: pollutant concentration range mapped to an index range. */
export interface AqiBreakpoint {
  readonly concLow: number;
  readonly concHigh: number;
  readonly indexLow: number;
  readonly indexHigh: number;
}

/**
 * CPCB National Air Quality Index breakpoints, 24 h averages, µg/m³.
 * Source: CPCB "National Air Quality Index" (2014), Table 2.
 * The open-ended "Severe" band is capped at the commonly used upper bound so the index tops out at 500.
 */
export const PM25_BREAKPOINTS: readonly AqiBreakpoint[] = [
  { concLow: 0, concHigh: 30, indexLow: 0, indexHigh: 50 },
  { concLow: 30, concHigh: 60, indexLow: 50, indexHigh: 100 },
  { concLow: 60, concHigh: 90, indexLow: 100, indexHigh: 200 },
  { concLow: 90, concHigh: 120, indexLow: 200, indexHigh: 300 },
  { concLow: 120, concHigh: 250, indexLow: 300, indexHigh: 400 },
  { concLow: 250, concHigh: 380, indexLow: 400, indexHigh: 500 },
];

/** CPCB PM10 breakpoints, 24 h averages, µg/m³ (same source and Severe cap as PM2.5). */
export const PM10_BREAKPOINTS: readonly AqiBreakpoint[] = [
  { concLow: 0, concHigh: 50, indexLow: 0, indexHigh: 50 },
  { concLow: 50, concHigh: 100, indexLow: 50, indexHigh: 100 },
  { concLow: 100, concHigh: 250, indexLow: 100, indexHigh: 200 },
  { concLow: 250, concHigh: 350, indexLow: 200, indexHigh: 300 },
  { concLow: 350, concHigh: 430, indexLow: 300, indexHigh: 400 },
  { concLow: 430, concHigh: 510, indexLow: 400, indexHigh: 500 },
];

/** The top of the index: the Severe band ends here. */
export const AQI_MAX = 500;
