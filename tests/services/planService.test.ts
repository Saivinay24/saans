/** The plan service end to end, with a fake network and model: verified AI text, hallucinations replaced, coordinates without geocoding. */
import { expect, it, vi } from "vitest";
import { createPlan } from "@/lib/services/planService";
import { hourly, request, winterCurve } from "../helpers/fixtures";

/** Open-Meteo's air-quality reply for the winter curve: dirty nights, clean afternoons. */
function airResponse(): Response {
  const points = hourly(winterCurve);
  return new Response(
    JSON.stringify({
      timezone: "Asia/Kolkata",
      current: { time: "2026-11-28T06:00", pm2_5: 186, pm10: 240 },
      hourly: {
        time: points.map((p) => p.time),
        pm2_5: points.map((p) => p.pm25),
        pm10: points.map((p) => p.pm10),
      },
    }),
  );
}

/** Answers geocoding with Lucknow at `lat` and air quality with the winter curve. */
function fakeFetch(lat: number): typeof fetch {
  return vi.fn<typeof fetch>(async (input) => {
    const url = input instanceof Request ? input.url : input.toString();
    if (url.includes("geocoding")) {
      return new Response(
        JSON.stringify({
          results: [
            {
              name: "Lucknow",
              latitude: lat,
              longitude: 80.95,
              country_code: "IN",
              admin1: "Uttar Pradesh",
            },
          ],
        }),
      );
    }
    return airResponse();
  });
}

it("serves a verified AI plan when every number is grounded", async () => {
  const generate = vi.fn().mockResolvedValue(
    JSON.stringify({
      headline: "Very Poor air today",
      overview: "Children are most at risk.",
      items: [
        { id: "mask", title: "Title", explanation: "A snug N95 means about 80% less PM2.5." },
      ],
    }),
  );
  const plan = await createPlan(request({ location: { city: "Lucknow" } }), {
    fetchImpl: fakeFetch(26.85),
    generate,
  });
  expect(plan.place.name).toBe("Lucknow");
  expect(plan.aqi.category.label).toBe("Very Poor");
  expect(plan.headline).toBe("Very Poor air today");
  expect(plan.facts.find((f) => f.id === "mask")?.source).toBe("ai");
  expect(plan.aiUsed).toBe(true);
  expect(plan.aiVerified).toBe(false);
});

it("replaces a hallucinated line with the rule text", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const generate = vi.fn().mockResolvedValue(
    JSON.stringify({
      headline: "h",
      overview: "o",
      items: [{ id: "mask", title: "Title", explanation: "Masks cut 99% of smog." }],
    }),
  );
  // Different language so the narrative cache from the previous test is not reused.
  const plan = await createPlan(request({ location: { city: "Lucknow" }, language: "hi" }), {
    fetchImpl: fakeFetch(26.86),
    generate,
  });
  expect(plan.facts.find((f) => f.id === "mask")?.source).toBe("rules");
  expect(warn).toHaveBeenCalled();
  warn.mockRestore();
});

it("works from browser coordinates without geocoding", async () => {
  const fetchImpl = fakeFetch(0);
  const plan = await createPlan(request({ location: { lat: 22.57, lon: 88.36 } }), {
    fetchImpl,
    generate: vi.fn().mockResolvedValue("bad"),
  });
  expect(plan.place.name).toBe("Your location");
  expect(plan.aiUsed).toBe(false);
  expect(plan.headline).toContain("Very Poor");
  expect(
    vi
      .mocked(fetchImpl)
      .mock.calls.some(([u]) =>
        (u instanceof Request ? u.url : u.toString()).includes("geocoding"),
      ),
  ).toBe(false);
});
