/** The commute switch that saves the most CO2, with the weekly and yearly figures. */
import { bestCommuteSwitch } from "@/lib/domain/impact";
import { type Rule } from "./types";

/** For a private-vehicle commute: the greener switch that saves the most CO2, weekly and yearly. */
export const commute: Rule = ({ request }) => {
  const { commuteMode, commuteKmPerDay, commuteDaysPerWeek } = request.lifestyle;
  const change = bestCommuteSwitch(commuteMode, commuteKmPerDay, commuteDaysPerWeek);
  if (!change) return [];
  return [
    {
      id: "commute",
      category: "alternative",
      title: `Switch some commutes to ${change.label}`,
      detail: `Your ${commuteKmPerDay} km a day, ${commuteDaysPerWeek} days a week, would emit ${change.percentSaved}% less CO2 by ${change.label}. Fewer vehicles idling is also less street-level smog for everyone.`,
      impact: `${change.weeklyKgSaved} kg CO2 saved a week, about ${change.yearlyKgSaved} kg a year`,
      numbers: [
        commuteKmPerDay,
        commuteDaysPerWeek,
        change.percentSaved,
        change.weeklyKgSaved,
        change.yearlyKgSaved,
      ],
    },
  ];
};
