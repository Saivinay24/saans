/** From Poor upward, report open burning: one report can stop a street-level source. */
import { POOR_LEVEL, type Rule } from "./types";

/** From Poor upward: how to report open burning, the one source a single family can help stop. */
export const community: Rule = ({ aqi }) =>
  aqi.category.level >= POOR_LEVEL
    ? [
        {
          id: "community",
          category: "community",
          title: "Report open burning nearby",
          detail:
            "Garbage and leaf burning spikes local PM2.5 within minutes. Report it on CPCB's Sameer app or your city's grievance line, and ask your RWA to ban it during smog season.",
          impact: "One report can stop a source affecting the whole street",
          numbers: [],
        },
      ]
    : [];
