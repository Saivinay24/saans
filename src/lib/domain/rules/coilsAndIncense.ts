/** Mosquito coils and incense are a large indoor source; offer cleaner swaps. */
import { MOSQUITO_COIL_CIGARETTE_EQUIVALENT } from "@/lib/constants";
import { type Rule } from "./types";

/** When the home burns coils or incense: what one coil equals in cigarettes, and cleaner swaps. */
export const coilsAndIncense: Rule = ({ request }) =>
  request.home.usesCoilsOrIncense
    ? [
        {
          id: "coils-incense",
          category: "indoor",
          title: "Swap mosquito coils and incense",
          detail: `One burning coil releases as much fine particulate as about ${MOSQUITO_COIL_CIGARETTE_EQUIVALENT} cigarettes. Use bed nets, window mesh or a plug-in repellent, and keep incense for outdoors.`,
          impact: "Removes one of the largest indoor PM2.5 sources",
          numbers: [MOSQUITO_COIL_CIGARETTE_EQUIVALENT],
        },
      ]
    : [];
