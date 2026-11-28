import { describe, expect, it, vi } from "vitest";
import { buildPlan } from "@/lib/domain/plan";
import { buildAirQualityUrl, cacheKey, parseAirQuality } from "@/lib/services/airQuality";
import { buildPrompt, narratePlan } from "@/lib/services/gemini";
import { pickPlace } from "@/lib/services/geocode";
import { DELHI, air, request } from "./helpers/fixtures";

describe("air quality provider", () => {
  const raw = {
    timezone: "Asia/Kolkata",
    current: { time: "2026-11-28T06:00", pm2_5: 186.3, pm10: 240.1 },
    hourly: { time: ["2026-11-28T06:00", "2026-11-28T07:00", "2026-11-28T08:00"], pm2_5: [180, null, 150], pm10: [230, 220, null] },
  };

  it("parses the response and drops incomplete hours instead of guessing", () => {
    const snap = parseAirQuality(raw);
    expect(snap).toMatchObject({ timezone: "Asia/Kolkata", pm25: 186.3, pm10: 240.1 });
    expect(snap.hourly).toEqual([{ time: "2026-11-28T06:00", pm25: 180, pm10: 230 }]);
  });

  it("rejects malformed or empty readings", () => {
    expect(() => parseAirQuality({ nope: true })).toThrow(/unavailable/);
    expect(() => parseAirQuality({ ...raw, current: { ...raw.current, pm2_5: null } })).toThrow(/unavailable/);
  });

  it("builds the request URL and a ~1 km cache key", () => {
    const url = new URL(buildAirQualityUrl(28.6139, 77.209));
    expect(url.searchParams.get("hourly")).toBe("pm2_5,pm10");
    expect(url.searchParams.get("timezone")).toBe("auto");
    expect(cacheKey(28.61391, 77.20901)).toBe("28.61,77.21");
  });
});

describe("geocoding", () => {
  it("prefers the Indian match", () => {
    const place = pickPlace({
      results: [
        { name: "Delhi", latitude: 42.2, longitude: -74.9, country_code: "US" },
        { name: "Delhi", latitude: 28.65, longitude: 77.23, country_code: "IN", admin1: "Delhi" },
      ],
    });
    expect(place).toEqual({ name: "Delhi", region: "Delhi", lat: 28.65, lon: 77.23 });
  });

  it("returns a 404 AppError when nothing matches", () => {
    expect(() => pickPlace({})).toThrow(expect.objectContaining({ status: 404 }));
  });
});

describe("Gemini narrator", () => {
  const plan = buildPlan(request(), DELHI, air());

  it("sends only computed facts and enums, never free text from the user", () => {
    const prompt = JSON.parse(buildPrompt(plan, "hi"));
    expect(prompt.language).toBe("Hindi");
    expect(prompt.facts.map((f: { id: string }) => f.id)).toEqual(plan.facts.map((f) => f.id));
    expect(prompt.place).toBe("Delhi");
  });

  it("names vulnerable members only when the air is above Good", () => {
    const withKids = buildPlan(
      request({ household: { children: true, elderly: false, respiratoryCondition: false, heartCondition: false, pregnancy: false } }),
      DELHI,
      air(),
    );
    expect(JSON.parse(buildPrompt(withKids, "en")).mostAtRisk).toEqual(withKids.aqi.category.level > 0 ? ["children"] : []);
    const goodDay = { ...withKids, aqi: { ...withKids.aqi, category: { ...withKids.aqi.category, level: 0, label: "Good" } } };
    expect(JSON.parse(buildPrompt(goodDay, "en")).mostAtRisk).toEqual([]);
  });

  it("returns the parsed narrative from the generator", async () => {
    const generate = vi
      .fn()
      .mockResolvedValue(JSON.stringify({ headline: "h", overview: "o", items: [{ id: "mask", title: "Title", explanation: "Wear an N95." }] }));
    const out = await narratePlan(plan, "en", generate);
    expect(out?.items[0]?.id).toBe("mask");
    expect(generate.mock.calls[0]?.[0]).toContain("Use ONLY numbers");
  });

  it("caches identical prompts", async () => {
    const generate = vi.fn().mockResolvedValue(JSON.stringify({ headline: "h", overview: "o", items: [] }));
    const fresh = buildPlan(request({ language: "ta" }), DELHI, air());
    await narratePlan(fresh, "ta", generate);
    await narratePlan(fresh, "ta", generate);
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("returns null on invalid JSON, schema mismatch or errors", async () => {
    const quiet = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await narratePlan(plan, "bn", vi.fn().mockResolvedValue("not json"))).toBeNull();
    expect(await narratePlan(plan, "mr", vi.fn().mockResolvedValue('{"headline":1}'))).toBeNull();
    expect(await narratePlan(plan, "te", vi.fn().mockRejectedValue(new Error("timeout")))).toBeNull();
    quiet.mockRestore();
  });
});

describe("Gemini response schema", () => {
  it("restricts fact ids to the plan's own ids", async () => {
    const generate = vi.fn().mockResolvedValue(JSON.stringify({ headline: "h", overview: "o", items: [] }));
    const plan = buildPlan(request({ language: "mr" }), DELHI, air({ pm25: 140 }));
    await narratePlan(plan, "mr", generate);
    const schema = generate.mock.calls[0]?.[2] as { properties: { items: { items: { properties: { id: { enum: string[] } } } } } };
    expect(schema.properties.items.items.properties.id.enum).toEqual(plan.facts.map((f) => f.id));
  });
});
