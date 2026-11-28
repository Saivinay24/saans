/** City name to coordinates with Open-Meteo geocoding, Indian matches first, cached for a day. */
import { z } from "zod";
import { GEOCODE_CACHE_TTL_MS } from "@/lib/constants";
import { TtlCache } from "@/lib/cache";
import type { Place } from "@/lib/domain/plan";
import { AppError } from "@/lib/http/errors";
import { fetchJson } from "@/lib/http/fetchJson";

const GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search";

const GeocodeSchema = z.object({
  results: z
    .array(
      z.object({
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        admin1: z.string().optional(),
        country_code: z.string().optional(),
      }),
    )
    .optional(),
});

const cache = new TtlCache<Place>(GEOCODE_CACHE_TTL_MS);

/** Indian results first (the app's audience), otherwise the provider's top match. */
export function pickPlace(raw: unknown): Place {
  const parsed = GeocodeSchema.safeParse(raw);
  const results = parsed.success ? (parsed.data.results ?? []) : [];
  const best = results.find((r) => r.country_code === "IN") ?? results[0];
  if (!best)
    throw new AppError(
      "NOT_FOUND",
      "We couldn't find that city. Try the nearest large city or use your location.",
      404,
    );
  return { name: best.name, region: best.admin1, lat: best.latitude, lon: best.longitude };
}

/** City name to coordinates, cached for 24 hours. */
export function geocodeCity(city: string, fetchImpl?: typeof fetch): Promise<Place> {
  const key = city.trim().toLowerCase();
  return cache.getOrSet(key, async () => {
    const params = new URLSearchParams({
      name: city.trim(),
      count: "5",
      language: "en",
      format: "json",
    });
    return pickPlace(await fetchJson(`${GEOCODE_URL}?${params.toString()}`, undefined, fetchImpl));
  });
}
