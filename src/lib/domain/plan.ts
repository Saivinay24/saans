/** The deterministic core: request, place and air in; AQI, risk, forecast and grounded facts out. No I/O. */
import { nationalAqi, type AqiResult } from "@/lib/domain/aqi";
import { buildFacts, type Fact } from "@/lib/domain/recommendations";
import { householdRisk, sensitiveMembers, type RiskLevel } from "@/lib/domain/risk";
import { pickWindows, upcoming, type HourlyPoint, type WindowPick } from "@/lib/domain/windows";
import type { PlanRequest } from "@/lib/schemas";

/** Air-quality snapshot the engine needs, independent of the data provider. */
export interface AirSnapshot {
  readonly timezone: string;
  /** Local wall-clock ISO of the current reading, e.g. "2026-11-28T07:00". */
  readonly currentTime: string;
  readonly pm25: number;
  readonly pm10: number;
  readonly hourly: readonly HourlyPoint[];
}

/** Where the plan is for: a geocoded city, or the user's rounded coordinates. */
export interface Place {
  readonly name: string;
  readonly region?: string;
  readonly lat: number;
  readonly lon: number;
}

/** The deterministic plan: place, today's air and index, forecast windows, household risk and the facts. */
export interface Plan {
  readonly place: Place;
  readonly observedAt: string;
  readonly timezone: string;
  readonly pm25: number;
  readonly pm10: number;
  readonly aqi: AqiResult;
  readonly risk: RiskLevel;
  readonly sensitive: readonly string[];
  readonly forecast: readonly HourlyPoint[];
  readonly cleanestHour: WindowPick | null;
  readonly facts: readonly Fact[];
}

/** The deterministic core: pure function from (request, place, air) to a plan with grounded facts. */
export function buildPlan(request: PlanRequest, place: Place, air: AirSnapshot): Plan {
  const aqi = nationalAqi(air.pm25, air.pm10);
  const sensitive = sensitiveMembers(request.household);
  const risk = householdRisk(aqi.category.level, request.household);
  const forecast = upcoming(air.hourly, air.currentTime);
  const facts = buildFacts({ request, aqi, pm25: air.pm25, forecast, risk, sensitive });
  return {
    place,
    observedAt: air.currentTime,
    timezone: air.timezone,
    pm25: Math.round(air.pm25),
    pm10: Math.round(air.pm10),
    aqi,
    risk,
    sensitive,
    forecast,
    cleanestHour: pickWindows(forecast, 1),
    facts,
  };
}
