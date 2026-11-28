/** Operating limits: the waking day, forecast horizon, cache lifetimes, timeouts and request size. */

/** Hours we treat as "waking day" when searching for activity windows (local time). */
export const WAKING_HOUR_START = 6;
/** End of the waking day (exclusive), local hour. */
export const WAKING_HOUR_END = 22;

/** How far ahead the forecast is used, hours. */
export const FORECAST_HORIZON_HOURS = 24;

/** Cache lifetimes, milliseconds. Air quality updates hourly, so 10 minutes keeps it fresh without hammering the API. */
export const AIR_QUALITY_CACHE_TTL_MS = 10 * 60 * 1000;
/** City coordinates do not move: geocoding results are kept for a day. */
export const GEOCODE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
/** A narrative is reused for the same facts and language for 10 minutes, in step with the air data. */
export const NARRATIVE_CACHE_TTL_MS = 10 * 60 * 1000;
/** Entries per cache before the oldest is evicted, so memory stays bounded. */
export const CACHE_MAX_ENTRIES = 500;

/** Upstream HTTP timeout, milliseconds. */
export const UPSTREAM_TIMEOUT_MS = 6000;

/** Largest JSON body the plan endpoint accepts, bytes. The real payload is under 1 KB. */
export const MAX_BODY_BYTES = 4096;

/** Relative tolerance when matching a number in AI text to a computed fact (rounding and unit formatting). */
export const NUMBER_MATCH_TOLERANCE = 0.02;
