/**
 * Every number the engine relies on lives here, with its source.
 * Domain modules import from this file; nothing else hardcodes a threshold.
 */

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

export const PM10_BREAKPOINTS: readonly AqiBreakpoint[] = [
  { concLow: 0, concHigh: 50, indexLow: 0, indexHigh: 50 },
  { concLow: 50, concHigh: 100, indexLow: 50, indexHigh: 100 },
  { concLow: 100, concHigh: 250, indexLow: 100, indexHigh: 200 },
  { concLow: 250, concHigh: 350, indexLow: 200, indexHigh: 300 },
  { concLow: 350, concHigh: 430, indexLow: 300, indexHigh: 400 },
  { concLow: 430, concHigh: 510, indexLow: 400, indexHigh: 500 },
];

export const AQI_MAX = 500;

/**
 * Inhalation rates in m³ per hour for an adult, by activity intensity.
 * Source: US EPA Exposure Factors Handbook (2011), Chapter 6, Table 6-2 (rounded, adults 21-61 y).
 */
export const BREATHING_RATE_M3_PER_HOUR = {
  rest: 0.4,
  light: 0.7,
  moderate: 1.6,
  vigorous: 3.0,
} as const;

/**
 * Indoor/outdoor PM2.5 ratio for a closed home without filtration, and the extra
 * reduction a correctly sized HEPA purifier achieves in the room it serves.
 * Sources: Chen & Zhao, Atmos. Environ. 45 (2011) review of I/O ratios (typical 0.5-0.9; we take 0.7);
 * Delhi field trials of HEPA purifiers report 50-80% indoor reduction (we take the conservative 50%).
 */
export const INDOOR_OUTDOOR_RATIO_CLOSED = 0.7;
export const INDOOR_OUTDOOR_RATIO_OPEN = 1.0;
export const HEPA_REDUCTION = 0.5;

/** A well-fitted N95 (FFP2) respirator filters at least 95% of 0.3 µm particles; real-world fit leakage puts it nearer 80%. */
export const N95_REAL_WORLD_REDUCTION = 0.8;

/**
 * Tailpipe CO2 per passenger-km, kg.
 * Sources: ICCT India fleet averages (petrol car ~140 g/km, 2-wheeler ~40 g/km);
 * DMRC sustainability report (~15 g per passenger-km for metro); bus at typical urban occupancy ~25 g/pkm.
 */
export const CO2_KG_PER_PASSENGER_KM = {
  car: 0.14,
  twoWheeler: 0.04,
  bus: 0.025,
  metro: 0.015,
  autoRickshaw: 0.07,
  walkOrCycle: 0,
} as const;

/** Weeks used to annualise weekly savings. */
export const WEEKS_PER_YEAR = 52;

/**
 * One burning mosquito coil releases PM2.5 comparable to 75-137 cigarettes.
 * Source: Liu W. et al., Environ. Health Perspect. 111 (2003) 1454-1460. We cite the low end.
 */
export const MOSQUITO_COIL_CIGARETTE_EQUIVALENT = 75;

/** Hours we treat as "waking day" when searching for activity windows (local time). */
export const WAKING_HOUR_START = 6;
export const WAKING_HOUR_END = 22;

/** How far ahead the forecast is used, hours. */
export const FORECAST_HORIZON_HOURS = 24;

/** Cache lifetimes, milliseconds. Air quality updates hourly, so 10 minutes keeps it fresh without hammering the API. */
export const AIR_QUALITY_CACHE_TTL_MS = 10 * 60 * 1000;
export const GEOCODE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
export const NARRATIVE_CACHE_TTL_MS = 10 * 60 * 1000;
export const CACHE_MAX_ENTRIES = 500;

/** Upstream HTTP timeout, milliseconds. */
export const UPSTREAM_TIMEOUT_MS = 6000;

/** Largest JSON body the plan endpoint accepts, bytes. The real payload is under 1 KB. */
export const MAX_BODY_BYTES = 4096;

/** Relative tolerance when matching a number in AI text to a computed fact (rounding and unit formatting). */
export const NUMBER_MATCH_TOLERANCE = 0.02;
