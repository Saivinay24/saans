/** When to air the house out: the cleanest hour, and the hour to keep windows shut. */
import { formatHour, hourNumbers, pickWindows } from "@/lib/domain/windows";
import { type Rule } from "./types";

/** The cleanest hour to air the home out, and the dirtiest hour to keep windows shut. */
export const ventilationTiming: Rule = ({ forecast }) => {
  const picked = pickWindows(forecast, 1);
  if (!picked) return [];
  const { best, worst } = picked;
  return [
    {
      id: "ventilate",
      category: "indoor",
      title: `Air out the house at ${formatHour(best.startHour)}`,
      detail: `Open windows for 10-15 minutes when outdoor PM2.5 is lowest (${best.meanPm25} µg/m³), then shut them. Keep them closed around ${formatHour(worst.startHour)} (${worst.meanPm25} µg/m³).`,
      impact: "Clears cooking fumes and CO2 without letting in the worst smog",
      numbers: [
        best.meanPm25,
        worst.meanPm25,
        10,
        15,
        ...hourNumbers(best.startHour),
        ...hourNumbers(worst.startHour),
      ],
    },
  ];
};
