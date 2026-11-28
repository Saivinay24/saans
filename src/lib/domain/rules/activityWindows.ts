/**
 * One fact per outdoor activity: the best time for it, or how to protect it when it cannot move,
 * or moving it indoors on a Severe day when it is vigorous.
 */
import { BREATHING_RATE_M3_PER_HOUR, N95_REAL_WORLD_REDUCTION, PM25_BREAKPOINTS } from "@/lib/constants";
import { categoryFor, subIndex } from "@/lib/domain/aqi";
import { estimatedIndoorPm25, inhaledDoseUg, percentReduction } from "@/lib/domain/impact";
import { formatHour, hourNumbers, pickWindows, type WindowPick } from "@/lib/domain/windows";
import type { Activity } from "@/lib/schemas";
import { POOR_LEVEL, type Fact, type Rule } from "./types";

const SEVERE_LEVEL = 5;

interface ActivityProfile {
  readonly label: string;
  readonly hours: number;
  readonly breathing: keyof typeof BREATHING_RATE_M3_PER_HOUR;
  /** False for activities the family cannot reschedule, like a work shift. */
  readonly movable: boolean;
}

const ACTIVITY_PROFILES: Readonly<Record<Activity, ActivityProfile>> = {
  morningWalk: { label: "walk", hours: 1, breathing: "light", movable: true },
  run: { label: "run or workout", hours: 1, breathing: "vigorous", movable: true },
  schoolRun: { label: "school drop-off", hours: 1, breathing: "light", movable: false },
  outdoorPlay: { label: "children's outdoor play", hours: 1, breathing: "moderate", movable: true },
  outdoorWork: { label: "outdoor work", hours: 8, breathing: "moderate", movable: false },
};

/** CPCB band level (0-5) for a PM2.5 concentration. */
const levelOf = (pm25: number): number => categoryFor(subIndex(pm25, PM25_BREAKPOINTS)).level;

/** What each builder needs: the activity, its profile, today's windows, and whether a purifier is at home. */
interface Case {
  readonly id: string;
  readonly profile: ActivityProfile;
  readonly picked: WindowPick;
  readonly hasPurifier: boolean;
}

/** Severe day, vigorous activity: even the cleanest hour is too dirty, so move it indoors. */
function moveIndoors({ id, profile, picked: { best }, hasPurifier }: Case): Fact {
  const indoor = estimatedIndoorPm25(best.meanPm25, hasPurifier);
  const saved = percentReduction(best.meanPm25, indoor);
  return {
    id,
    category: "routine",
    title: `Move your ${profile.label} indoors today`,
    detail: `Even the cleanest hour (${formatHour(best.startHour)}) forecasts ${best.meanPm25} µg/m³ outside. Indoors with windows shut is about ${indoor} µg/m³.`,
    impact: `${saved}% less PM2.5 inhaled than the cleanest outdoor hour`,
    numbers: [best.meanPm25, indoor, saved, ...hourNumbers(best.startHour)],
  };
}

/** Fixed activity on a day whose worst stretch stays below Poor: reassure, no mask needed. */
function fineToday({ id, profile, picked: { best, worst } }: Case): Fact {
  return {
    id,
    category: "routine",
    title: `The ${profile.label} is fine today`,
    detail: `Even the worst stretch, around ${formatHour(worst.startHour)}, forecasts ${worst.meanPm25} µg/m³, below the Poor band, so no mask is needed. Cleanest is ${formatHour(best.startHour)} at ${best.meanPm25} µg/m³.`,
    numbers: [worst.meanPm25, best.meanPm25, ...hourNumbers(worst.startHour), ...hourNumbers(best.startHour)],
  };
}

/** Fixed activity on a Poor-or-worse stretch: wear an N95, and name the cleanest hour in case it can shift. */
function protect({ id, profile, picked: { best, worst } }: Case): Fact {
  const reduction = Math.round(N95_REAL_WORLD_REDUCTION * 100);
  return {
    id,
    category: "routine",
    title: `Protect the ${profile.label}`,
    detail: `This can't move, so wear a well-fitted N95 for it. The worst stretch is around ${formatHour(worst.startHour)} at ${worst.meanPm25} µg/m³; if any flexibility exists, ${formatHour(best.startHour)} is cleanest at ${best.meanPm25} µg/m³.`,
    impact: `An N95 cuts inhaled PM2.5 by about ${reduction}%`,
    numbers: [reduction, worst.meanPm25, best.meanPm25, ...hourNumbers(worst.startHour), ...hourNumbers(best.startHour)],
  };
}

/** Movable activity: the cleanest window, and how much less is inhaled than at the worst time. */
function bestTime({ id, profile, picked: { best, worst } }: Case): Fact {
  const rate = BREATHING_RATE_M3_PER_HOUR[profile.breathing];
  const saved = percentReduction(inhaledDoseUg(worst.meanPm25, rate, profile.hours), inhaledDoseUg(best.meanPm25, rate, profile.hours));
  return {
    id,
    category: "routine",
    title: `Best time for your ${profile.label}: ${formatHour(best.startHour)}`,
    detail: `Forecast PM2.5 is ${best.meanPm25} µg/m³ from ${formatHour(best.startHour)} to ${formatHour(best.endHour)}, versus ${worst.meanPm25} µg/m³ around ${formatHour(worst.startHour)}.`,
    impact: `${saved}% less PM2.5 inhaled than at the worst time`,
    numbers: [best.meanPm25, worst.meanPm25, saved, ...hourNumbers(best.startHour), ...hourNumbers(best.endHour), ...hourNumbers(worst.startHour)],
  };
}

/** Picks the builder for one activity on today's air. */
function adviceFor(c: Case, level: number): Fact {
  if (level >= SEVERE_LEVEL && c.profile.breathing === "vigorous") return moveIndoors(c);
  if (c.profile.movable) return bestTime(c);
  return levelOf(c.picked.worst.meanPm25) < POOR_LEVEL ? fineToday(c) : protect(c);
}

export const activityWindows: Rule = ({ request, forecast, aqi }) =>
  request.lifestyle.activities.flatMap((activity): Fact[] => {
    const profile = ACTIVITY_PROFILES[activity];
    const picked = pickWindows(forecast, profile.hours);
    if (!picked) return [];
    return [adviceFor({ id: `activity-${activity}`, profile, picked, hasPurifier: request.home.hasPurifier }, aqi.category.level)];
  });
