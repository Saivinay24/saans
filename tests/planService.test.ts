import { describe, expect, it, vi } from "vitest";
import { createPlan } from "@/lib/services/planService";
import { hourly, request, winterCurve } from "./helpers/fixtures";

function fakeFetch(lat: number): typeof fetch {
  return vi.fn(async (input: string | URL | Request) => {
    const url = String(input);
    if (url.includes("geocoding")) {
      return new Response(JSON.stringify({ results: [{ name: "Lucknow", latitude: lat, longitude: 80.95, country_code: "IN", admin1: "Uttar Pradesh" }] }));
    }
    const points = hourly(winterCurve);
    return new Response(
      JSON.stringify({
        timezone: "Asia/Kolkata",
        current: { time: "2026-11-28T06:00", pm2_5: 186, pm10: 240 },
        hourly: { time: points.map((p) => p.time), pm2_5: points.map((p) => p.pm25), pm10: points.map((p) => p.pm10) },
      }),
    );
  }) as unknown as typeof fetch;
}

describe("createPlan end to end", () => {
  it("serves a verified AI plan when every number is grounded", async () => {
    const generate = vi.fn().mockResolvedValue(
      JSON.stringify({
        headline: "Very Poor air today",
        overview: "Children are most at risk.",
        items: [{ id: "mask", title: "Title", explanation: "A snug N95 means about 80% less PM2.5." }],
      }),
    );
    const plan = await createPlan(request({ location: { city: "Lucknow" } }), { fetchImpl: fakeFetch(26.85), generate });
    expect(plan.place.name).toBe("Lucknow");
    expect(plan.aqi.category.label).toBe("Very Poor");
    expect(plan.headline).toBe("Very Poor air today");
    expect(plan.facts.find((f) => f.id === "mask")?.source).toBe("ai");
    expect(plan.aiUsed).toBe(true);
    expect(plan.aiVerified).toBe(false);
  });

  it("replaces a hallucinated line with the rule text", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const generate = vi
      .fn()
      .mockResolvedValue(JSON.stringify({ headline: "h", overview: "o", items: [{ id: "mask", title: "Title", explanation: "Masks cut 99% of smog." }] }));
    // Different language so the narrative cache from the previous test is not reused.
    const plan = await createPlan(request({ location: { city: "Lucknow" }, language: "hi" }), { fetchImpl: fakeFetch(26.86), generate });
    expect(plan.facts.find((f) => f.id === "mask")?.source).toBe("rules");
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("works from browser coordinates without geocoding", async () => {
    const fetchImpl = fakeFetch(0);
    const plan = await createPlan(request({ location: { lat: 22.57, lon: 88.36 } }), { fetchImpl, generate: vi.fn().mockResolvedValue("bad") });
    expect(plan.place.name).toBe("Your location");
    expect(plan.aiUsed).toBe(false);
    expect(plan.headline).toContain("Very Poor");
    expect(vi.mocked(fetchImpl).mock.calls.some(([u]) => String(u).includes("geocoding"))).toBe(false);
  });
});
