/** Cooking fuel advice: switch away from solid fuel, or vent gas cooking. */
import { type Rule } from "./types";

/** Wood or coal: move to LPG or induction; gas: lid on and exhaust fan on; electric needs nothing. */
export const cooking: Rule = ({ request }) => {
  switch (request.home.cookingFuel) {
    case "biomass":
      return [
        {
          id: "cooking",
          category: "alternative",
          title: "Move from wood or coal to LPG or induction",
          detail:
            "Solid-fuel cooking is the biggest indoor pollution source in Indian homes. LPG (PMUY connection) or an induction plate removes the smoke at the source.",
          impact: "Cuts kitchen smoke almost entirely",
          numbers: [],
        },
      ];
    case "lpg":
      return [
        {
          id: "cooking",
          category: "indoor",
          title: "Lid on, exhaust fan on",
          detail:
            "Gas cooking adds fine particles and NO2. Use the chimney or exhaust fan, cook with lids, and keep the kitchen door closed to the bedrooms.",
          impact: "Keeps cooking emissions out of the rest of the home",
          numbers: [],
        },
      ];
    case "electric":
      return [];
  }
};
