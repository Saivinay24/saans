/** From Poor upward, an N95 for every trip outside (only when the family goes out). */
import { N95_REAL_WORLD_REDUCTION } from "@/lib/constants";
import { POOR_LEVEL, type Rule } from "./types";

/** From Poor upward, for families that go out: a well-fitted N95 and how much it cuts inhaled PM2.5. */
export const maskOutdoors: Rule = ({ aqi, request }) => {
  if (aqi.category.level < POOR_LEVEL || request.lifestyle.activities.length === 0) return [];
  const reduction = Math.round(N95_REAL_WORLD_REDUCTION * 100);
  return [
    {
      id: "mask",
      category: "health",
      title: "N95 for every trip outside",
      detail:
        "Cloth and surgical masks do little against PM2.5. A snug N95 with no gaps at the nose is what works; children need child-size masks.",
      impact: `About ${reduction}% less PM2.5 inhaled`,
      numbers: [reduction],
    },
  ];
};
