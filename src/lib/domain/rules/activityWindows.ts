/**
 * One fact per outdoor activity: the best time for it, or how to protect it when it cannot move,
 * or moving it indoors on a Severe day when it is vigorous.
 */
import { PM25_BREAKPOINTS } from "@/lib/constants";
import { categoryFor, subIndex } from "@/lib/domain/aqi";
import { pickWindows } from "@/lib/domain/windows";
import type { Activity } from "@/lib/schemas";
import { fineToday, moveIndoors, protect } from "./activityAdvice";
import { bestTime } from "./activityBestTime";
import type { ActivityProfile, Case } from "./activityCase";
import { POOR_LEVEL, type Fact, type Rule } from "./types";

const SEVERE_LEVEL = 5;

const ACTIVITY_PROFILES: Readonly<Record<Activity, ActivityProfile>> = {
  morningWalk: { label: "walk", hours: 1, breathing: "light", movable: true },
  run: { label: "run or workout", hours: 1, breathing: "vigorous", movable: true },
  schoolRun: { label: "school drop-off", hours: 1, breathing: "light", movable: false },
  outdoorPlay: { label: "children's outdoor play", hours: 1, breathing: "moderate", movable: true },
  outdoorWork: { label: "outdoor work", hours: 8, breathing: "moderate", movable: false },
};

/** CPCB band level (0-5) for a PM2.5 concentration. */
const levelOf = (pm25: number): number => categoryFor(subIndex(pm25, PM25_BREAKPOINTS)).level;

/** Picks the builder for one activity on today's air. */
function adviceFor(c: Case, level: number): Fact {
  if (level >= SEVERE_LEVEL && c.profile.breathing === "vigorous") return moveIndoors(c);
  if (c.profile.movable) return bestTime(c);
  return levelOf(c.picked.worst.meanPm25) < POOR_LEVEL ? fineToday(c) : protect(c);
}

/** One fact per activity the family does outdoors, timed or protected on today's forecast. */
export const activityWindows: Rule = ({ request, forecast, aqi }) =>
  request.lifestyle.activities.flatMap((activity): Fact[] => {
    const profile = ACTIVITY_PROFILES[activity];
    const picked = pickWindows(forecast, profile.hours);
    if (!picked) return [];
    return [
      adviceFor(
        { id: `activity-${activity}`, profile, picked, hasPurifier: request.home.hasPurifier },
        aqi.category.level,
      ),
    ];
  });
