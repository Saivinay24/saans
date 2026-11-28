/** The air-quality provider: parses Open-Meteo, drops incomplete hours instead of guessing, and keys the cache to about 1 km. */
import { describe, expect, it } from "vitest";
import { buildAirQualityUrl, cacheKey, parseAirQuality } from "@/lib/services/airQuality";

describe("air quality provider", () => {
  const raw = {
    timezone: "Asia/Kolkata",
    current: { time: "2026-11-28T06:00", pm2_5: 186.3, pm10: 240.1 },
    hourly: {
      time: ["2026-11-28T06:00", "2026-11-28T07:00", "2026-11-28T08:00"],
      pm2_5: [180, null, 150],
      pm10: [230, 220, null],
    },
  };

  it("parses the response and drops incomplete hours instead of guessing", () => {
    const snap = parseAirQuality(raw);
    expect(snap).toMatchObject({ timezone: "Asia/Kolkata", pm25: 186.3, pm10: 240.1 });
    expect(snap.hourly).toEqual([{ time: "2026-11-28T06:00", pm25: 180, pm10: 230 }]);
  });

  it("rejects malformed or empty readings", () => {
    expect(() => parseAirQuality({ nope: true })).toThrow(/unavailable/);
    expect(() => parseAirQuality({ ...raw, current: { ...raw.current, pm2_5: null } })).toThrow(
      /unavailable/,
    );
  });

  it("builds the request URL and a ~1 km cache key", () => {
    const url = new URL(buildAirQualityUrl(28.6139, 77.209));
    expect(url.searchParams.get("hourly")).toBe("pm2_5,pm10");
    expect(url.searchParams.get("timezone")).toBe("auto");
    expect(cacheKey(28.61391, 77.20901)).toBe("28.61,77.21");
  });
});
