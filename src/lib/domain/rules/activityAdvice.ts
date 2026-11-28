/** The four ways an activity can be advised: move it indoors, reassure, protect it, or name its best time. */
import { BREATHING_RATE_M3_PER_HOUR, N95_REAL_WORLD_REDUCTION } from "@/lib/constants";
import { estimatedIndoorPm25, inhaledDoseUg, percentReduction } from "@/lib/domain/impact";
import { formatHour, hourNumbers, type WindowPick } from "@/lib/domain/windows";
import type { Fact } from "./types";

/** How an activity is done: its label, how long, how hard the family breathes, and whether it can move. */
export interface ActivityProfile {
  readonly label: string;
  readonly hours: number;
  readonly breathing: keyof typeof BREATHING_RATE_M3_PER_HOUR;
  /** False for activities the family cannot reschedule, like a work shift. */
  readonly movable: boolean;
}

/** What each builder needs: the activity, its profile, today's windows, and whether a purifier is at home. */
export interface Case {
  readonly id: string;
  readonly profile: ActivityProfile;
  readonly picked: WindowPick;
  readonly hasPurifier: boolean;
}

/** Severe day, vigorous activity: even the cleanest hour is too dirty, so move it indoors. */
export function moveIndoors({ id, profile, picked: { best }, hasPurifier }: Case): Fact {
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
export function fineToday({ id, profile, picked: { best, worst } }: Case): Fact {
  return {
    id,
    category: "routine",
    title: `The ${profile.label} is fine today`,
    detail: `Even the worst stretch, around ${formatHour(worst.startHour)}, forecasts ${worst.meanPm25} µg/m³, below the Poor band, so no mask is needed. Cleanest is ${formatHour(best.startHour)} at ${best.meanPm25} µg/m³.`,
    numbers: [
      worst.meanPm25,
      best.meanPm25,
      ...hourNumbers(worst.startHour),
      ...hourNumbers(best.startHour),
    ],
  };
}

/** Fixed activity on a Poor-or-worse stretch: wear an N95, and name the cleanest hour in case it can shift. */
export function protect({ id, profile, picked: { best, worst } }: Case): Fact {
  const reduction = Math.round(N95_REAL_WORLD_REDUCTION * 100);
  return {
    id,
    category: "routine",
    title: `Protect the ${profile.label}`,
    detail: `This can't move, so wear a well-fitted N95 for it. The worst stretch is around ${formatHour(worst.startHour)} at ${worst.meanPm25} µg/m³; if any flexibility exists, ${formatHour(best.startHour)} is cleanest at ${best.meanPm25} µg/m³.`,
    impact: `An N95 cuts inhaled PM2.5 by about ${reduction}%`,
    numbers: [
      reduction,
      worst.meanPm25,
      best.meanPm25,
      ...hourNumbers(worst.startHour),
      ...hourNumbers(best.startHour),
    ],
  };
}

/** Movable activity: the cleanest window, and how much less is inhaled than at the worst time. */
export function bestTime({ id, profile, picked: { best, worst } }: Case): Fact {
  const rate = BREATHING_RATE_M3_PER_HOUR[profile.breathing];
  const saved = percentReduction(
    inhaledDoseUg(worst.meanPm25, rate, profile.hours),
    inhaledDoseUg(best.meanPm25, rate, profile.hours),
  );
  return {
    id,
    category: "routine",
    title: `Best time for your ${profile.label}: ${formatHour(best.startHour)}`,
    detail: `Forecast PM2.5 is ${best.meanPm25} µg/m³ from ${formatHour(best.startHour)} to ${formatHour(best.endHour)}, versus ${worst.meanPm25} µg/m³ around ${formatHour(worst.startHour)}.`,
    impact: `${saved}% less PM2.5 inhaled than at the worst time`,
    numbers: [
      best.meanPm25,
      worst.meanPm25,
      saved,
      ...hourNumbers(best.startHour),
      ...hourNumbers(best.endHour),
      ...hourNumbers(worst.startHour),
    ],
  };
}
