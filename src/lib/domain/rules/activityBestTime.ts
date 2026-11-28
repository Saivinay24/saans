/** Advice for an activity the family can move: its cleanest window, and how much less is inhaled there. */
import { BREATHING_RATE_M3_PER_HOUR } from "@/lib/constants";
import { inhaledDoseUg, percentReduction } from "@/lib/domain/impact";
import { formatHour, hourNumbers } from "@/lib/domain/windows";
import type { Case } from "./activityCase";
import type { Fact } from "./types";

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
