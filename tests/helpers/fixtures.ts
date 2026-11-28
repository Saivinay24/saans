/** Shared fixtures: a Delhi winter day, a typical family profile, and hourly curves to shape forecasts. */
import type { AirSnapshot } from "@/lib/domain/plan";
import type { HourlyPoint } from "@/lib/domain/windows";
import type { PlanRequest } from "@/lib/schemas";

/** 48 hourly points starting at local midnight; pm25 follows `shape(hour)`. */
export function hourly(shape: (hourIndex: number) => number, day = "2026-11-28"): HourlyPoint[] {
  return Array.from({ length: 48 }, (_, i) => {
    const date = new Date(`${day}T00:00:00Z`);
    date.setUTCHours(i);
    const pm25 = shape(i);
    return { time: date.toISOString().slice(0, 16), pm25, pm10: pm25 * 1.3 };
  });
}

/** Smog curve: dirty nights, cleanest mid-afternoon (how Delhi winter mixing behaves). */
export const winterCurve = (i: number): number => {
  const h = i % 24;
  return h >= 13 && h <= 16 ? 90 : h >= 19 || h <= 2 ? 260 : 170;
};

/** Today's air for Delhi on the winter curve; override any field. */
export function air(overrides: Partial<AirSnapshot> = {}): AirSnapshot {
  return {
    timezone: "Asia/Kolkata",
    currentTime: "2026-11-28T06:00",
    pm25: 186,
    pm10: 240,
    hourly: hourly(winterCurve),
    ...overrides,
  };
}

/** A family with a child, a morning walk and a school run, commuting 18 km by car; override any part. */
export function request(overrides: Partial<PlanRequest> = {}): PlanRequest {
  return {
    location: { city: "Delhi" },
    language: "en",
    household: {
      children: true,
      elderly: false,
      respiratoryCondition: false,
      heartCondition: false,
      pregnancy: false,
    },
    lifestyle: {
      activities: ["morningWalk", "schoolRun"],
      commuteMode: "car",
      commuteKmPerDay: 18,
      commuteDaysPerWeek: 5,
    },
    home: {
      hasPurifier: false,
      cookingFuel: "lpg",
      usesCoilsOrIncense: true,
      indoorSmoking: false,
    },
    ...overrides,
  };
}

/** The geocoded place every fixture plan is for. */
export const DELHI = {
  name: "Delhi",
  region: "National Capital Territory of Delhi",
  lat: 28.65,
  lon: 77.23,
};
