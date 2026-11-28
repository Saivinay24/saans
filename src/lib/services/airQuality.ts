/** Open-Meteo Air Quality (CAMS): URL, response validation, normalisation and a 1 km cache key. */
import { z } from "zod";
import { AIR_QUALITY_CACHE_TTL_MS } from "@/lib/constants";
import { TtlCache } from "@/lib/cache";
import type { AirSnapshot } from "@/lib/domain/plan";
import type { HourlyPoint } from "@/lib/domain/windows";
import { AppError } from "@/lib/http/errors";
import { fetchJson } from "@/lib/http/fetchJson";

const AIR_QUALITY_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";

const nullableNumbers = z.array(z.number().nullable());

/** The slice of the Open-Meteo Air Quality response we use (CAMS global model, hourly). */
const OpenMeteoAirSchema = z.object({
  timezone: z.string(),
  current: z.object({
    time: z.string(),
    pm2_5: z.number().nullable(),
    pm10: z.number().nullable(),
  }),
  hourly: z.object({ time: z.array(z.string()), pm2_5: nullableNumbers, pm10: nullableNumbers }),
});

const cache = new TtlCache<AirSnapshot>(AIR_QUALITY_CACHE_TTL_MS);

/** Coordinates rounded to ~1 km so nearby requests share a cache entry. */
export function cacheKey(lat: number, lon: number): string {
  return `${lat.toFixed(2)},${lon.toFixed(2)}`;
}

/** The Open-Meteo request for current and hourly PM2.5 and PM10, two days ahead, in the place's own time zone. */
export function buildAirQualityUrl(lat: number, lon: number): string {
  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lon.toFixed(4),
    current: "pm2_5,pm10",
    hourly: "pm2_5,pm10",
    forecast_days: "2",
    timezone: "auto",
  });
  return `${AIR_QUALITY_URL}?${params.toString()}`;
}

/** Validate and normalise a provider response. Hours with missing values are dropped, not guessed. */
export function parseAirQuality(raw: unknown): AirSnapshot {
  const parsed = OpenMeteoAirSchema.safeParse(raw);
  if (!parsed.success || parsed.data.current.pm2_5 === null || parsed.data.current.pm10 === null) {
    throw new AppError(
      "UPSTREAM",
      "Air-quality data is unavailable for this location right now.",
      502,
    );
  }
  const { timezone, current, hourly } = parsed.data;
  const points: HourlyPoint[] = [];
  hourly.time.forEach((time, i) => {
    const pm25 = hourly.pm2_5[i];
    const pm10 = hourly.pm10[i];
    if (typeof pm25 === "number" && typeof pm10 === "number") points.push({ time, pm25, pm10 });
  });
  return {
    timezone,
    currentTime: current.time,
    pm25: current.pm2_5 ?? 0,
    pm10: current.pm10 ?? 0,
    hourly: points,
  };
}

/** Current and 48 h forecast PM2.5/PM10 for a point, cached for 10 minutes. */
export function getAirQuality(
  lat: number,
  lon: number,
  fetchImpl?: typeof fetch,
): Promise<AirSnapshot> {
  return cache.getOrSet(cacheKey(lat, lon), async () =>
    parseAirQuality(await fetchJson(buildAirQualityUrl(lat, lon), undefined, fetchImpl)),
  );
}
