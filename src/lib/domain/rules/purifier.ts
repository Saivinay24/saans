/** From Poor upward: run the purifier where people sleep, or make one clean room. */
import { HEPA_REDUCTION, INDOOR_OUTDOOR_RATIO_CLOSED } from "@/lib/constants";
import { estimatedIndoorPm25 } from "@/lib/domain/impact";
import { POOR_LEVEL, type Rule } from "./types";

/** From Poor upward: run the purifier where people sleep, or make one clean room, with the indoor estimate. */
export const purifier: Rule = ({ pm25, aqi, request }) => {
  if (aqi.category.level < POOR_LEVEL) return [];
  const closed = estimatedIndoorPm25(pm25, false);
  const filtered = estimatedIndoorPm25(pm25, true);
  const saved = Math.round(HEPA_REDUCTION * 100);
  const ratioPct = Math.round(INDOOR_OUTDOOR_RATIO_CLOSED * 100);
  if (request.home.hasPurifier) {
    return [
      {
        id: "purifier",
        category: "indoor",
        title: "Run the purifier where people sleep",
        detail: `Keep it in the bedroom with the door shut overnight and on its high setting for the first hour. Estimated bedroom PM2.5: ${filtered} µg/m³ instead of ${closed}.`,
        impact: `About ${saved}% cleaner air in that room`,
        numbers: [filtered, closed, saved],
      },
    ];
  }
  return [
    {
      id: "purifier",
      category: "indoor",
      title: "Make one clean room",
      detail: `With windows shut, indoor air is still about ${ratioPct}% of outdoor (${closed} µg/m³ now). A HEPA purifier sized for one bedroom brings that to about ${filtered}. A box fan with a MERV-13 filter taped on is a low-cost alternative.`,
      impact: `About ${saved}% cleaner air where the family sleeps`,
      numbers: [ratioPct, closed, filtered, saved],
    },
  ];
};
