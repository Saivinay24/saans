/** Exposure science the impact numbers rest on, each value with its source. */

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
/** Extra indoor reduction from a correctly sized HEPA purifier in the room it serves (see above). */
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
