/** Smoking indoors outweighs anything a purifier can do; take it outside. */
import { type Rule } from "./types";

/** When someone smokes indoors: take it fully outside, naming the sensitive members it affects most. */
export const indoorSmoking: Rule = ({ request, sensitive }) =>
  request.home.indoorSmoking
    ? [
        {
          id: "smoking",
          category: "indoor",
          title: "Take smoking fully outside",
          detail: `Second-hand smoke stacks on top of smog${sensitive.length > 0 ? `, and ${sensitive.join(", ")} at home are most affected` : ""}. A purifier cannot keep up with a cigarette indoors.`,
          impact: "Removes the strongest avoidable indoor source",
          numbers: [],
        },
      ]
    : [];
