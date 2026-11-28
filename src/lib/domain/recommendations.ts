import {
  BREATHING_RATE_M3_PER_HOUR,
  HEPA_REDUCTION,
  INDOOR_OUTDOOR_RATIO_CLOSED,
  MOSQUITO_COIL_CIGARETTE_EQUIVALENT,
  N95_REAL_WORLD_REDUCTION,
  PM25_BREAKPOINTS,
} from "@/lib/constants";
import { categoryFor, subIndex, type AqiResult } from "@/lib/domain/aqi";
import { bestCommuteSwitch, estimatedIndoorPm25, inhaledDoseUg, percentReduction } from "@/lib/domain/impact";
import type { RiskLevel } from "@/lib/domain/risk";
import { formatHour, hourNumbers, pickWindows, type HourlyPoint } from "@/lib/domain/windows";
import type { Activity, PlanRequest } from "@/lib/schemas";

export type FactCategory = "health" | "routine" | "indoor" | "alternative" | "community";

/**
 * One verified recommendation. `detail` is the deterministic English text and the fallback;
 * `numbers` is every figure the detail uses, the only figures an AI explanation may cite.
 */
export interface Fact {
  readonly id: string;
  readonly category: FactCategory;
  readonly title: string;
  readonly detail: string;
  readonly impact?: string;
  readonly numbers: readonly number[];
}

/** Everything a rule may read. Built once per request. */
export interface RuleContext {
  readonly request: PlanRequest;
  readonly aqi: AqiResult;
  readonly pm25: number;
  readonly forecast: readonly HourlyPoint[];
  readonly risk: RiskLevel;
  readonly sensitive: readonly string[];
}

/** A rule returns zero or more facts. Rules are pure and independent: add one by appending to RULES. */
export type Rule = (ctx: RuleContext) => Fact[];

/** CPCB Poor and above: the level where the plan tells people to wear an N95. */
export const POOR_LEVEL = 3;

/** CPCB band level (0-5) for a PM2.5 concentration. */
function levelOf(pm25: number): number {
  return categoryFor(subIndex(pm25, PM25_BREAKPOINTS)).level;
}
const SEVERE_LEVEL = 5;

interface ActivityProfile {
  readonly label: string;
  readonly hours: number;
  readonly breathing: keyof typeof BREATHING_RATE_M3_PER_HOUR;
  /** False for activities the family cannot reschedule, like a work shift. */
  readonly movable: boolean;
}

const ACTIVITY_PROFILES: Readonly<Record<Activity, ActivityProfile>> = {
  morningWalk: { label: "walk", hours: 1, breathing: "light", movable: true },
  run: { label: "run or workout", hours: 1, breathing: "vigorous", movable: true },
  schoolRun: { label: "school drop-off", hours: 1, breathing: "light", movable: false },
  outdoorPlay: { label: "children's outdoor play", hours: 1, breathing: "moderate", movable: true },
  outdoorWork: { label: "outdoor work", hours: 8, breathing: "moderate", movable: false },
};

const healthAdvisory: Rule = ({ aqi, pm25, risk, sensitive }) => {
  const who = sensitive.length > 0 ? ` Most at risk at home: ${sensitive.join(", ")}.` : "";
  return [
    {
      id: "health-advisory",
      category: "health",
      title: `Air is ${aqi.category.label} (AQI ${aqi.value})`,
      detail: `PM2.5 is ${Math.round(pm25)} µg/m³. CPCB guidance: ${aqi.category.healthImpact} Household risk today: ${risk}.${who}`,
      numbers: [aqi.value, Math.round(pm25)],
    },
  ];
};

const activityWindows: Rule = ({ request, forecast, aqi }) =>
  request.lifestyle.activities.flatMap((activity): Fact[] => {
    const profile = ACTIVITY_PROFILES[activity];
    const rate = BREATHING_RATE_M3_PER_HOUR[profile.breathing];
    const picked = pickWindows(forecast, profile.hours);
    if (!picked) return [];
    const { best, worst } = picked;

    if (aqi.category.level >= SEVERE_LEVEL && profile.breathing === "vigorous") {
      const indoor = estimatedIndoorPm25(best.meanPm25, request.home.hasPurifier);
      const saved = percentReduction(best.meanPm25, indoor);
      return [
        {
          id: `activity-${activity}`,
          category: "routine",
          title: `Move your ${profile.label} indoors today`,
          detail: `Even the cleanest hour (${formatHour(best.startHour)}) forecasts ${best.meanPm25} µg/m³ outside. Indoors with windows shut is about ${indoor} µg/m³.`,
          impact: `${saved}% less PM2.5 inhaled than the cleanest outdoor hour`,
          numbers: [best.meanPm25, indoor, saved, ...hourNumbers(best.startHour)],
        },
      ];
    }

    if (!profile.movable && levelOf(worst.meanPm25) < POOR_LEVEL) {
      return [
        {
          id: `activity-${activity}`,
          category: "routine",
          title: `The ${profile.label} is fine today`,
          detail: `Even the worst stretch, around ${formatHour(worst.startHour)}, forecasts ${worst.meanPm25} µg/m³, below the Poor band, so no mask is needed. Cleanest is ${formatHour(best.startHour)} at ${best.meanPm25} µg/m³.`,
          numbers: [worst.meanPm25, best.meanPm25, ...hourNumbers(worst.startHour), ...hourNumbers(best.startHour)],
        },
      ];
    }

    if (!profile.movable) {
      const reduction = Math.round(N95_REAL_WORLD_REDUCTION * 100);
      return [
        {
          id: `activity-${activity}`,
          category: "routine",
          title: `Protect the ${profile.label}`,
          detail: `This can't move, so wear a well-fitted N95 for it. The worst stretch is around ${formatHour(worst.startHour)} at ${worst.meanPm25} µg/m³; if any flexibility exists, ${formatHour(best.startHour)} is cleanest at ${best.meanPm25} µg/m³.`,
          impact: `An N95 cuts inhaled PM2.5 by about ${reduction}%`,
          numbers: [reduction, worst.meanPm25, best.meanPm25, ...hourNumbers(worst.startHour), ...hourNumbers(best.startHour)],
        },
      ];
    }

    const doseBest = inhaledDoseUg(best.meanPm25, rate, profile.hours);
    const doseWorst = inhaledDoseUg(worst.meanPm25, rate, profile.hours);
    const saved = percentReduction(doseWorst, doseBest);
    return [
      {
        id: `activity-${activity}`,
        category: "routine",
        title: `Best time for your ${profile.label}: ${formatHour(best.startHour)}`,
        detail: `Forecast PM2.5 is ${best.meanPm25} µg/m³ from ${formatHour(best.startHour)} to ${formatHour(best.endHour)}, versus ${worst.meanPm25} µg/m³ around ${formatHour(worst.startHour)}.`,
        impact: `${saved}% less PM2.5 inhaled than at the worst time`,
        numbers: [best.meanPm25, worst.meanPm25, saved, ...hourNumbers(best.startHour), ...hourNumbers(best.endHour), ...hourNumbers(worst.startHour)],
      },
    ];
  });

const maskOutdoors: Rule = ({ aqi, request }) => {
  if (aqi.category.level < POOR_LEVEL || request.lifestyle.activities.length === 0) return [];
  const reduction = Math.round(N95_REAL_WORLD_REDUCTION * 100);
  return [
    {
      id: "mask",
      category: "health",
      title: "N95 for every trip outside",
      detail: "Cloth and surgical masks do little against PM2.5. A snug N95 with no gaps at the nose is what works; children need child-size masks.",
      impact: `About ${reduction}% less PM2.5 inhaled`,
      numbers: [reduction],
    },
  ];
};

const ventilationTiming: Rule = ({ forecast }) => {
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
      numbers: [best.meanPm25, worst.meanPm25, 10, 15, ...hourNumbers(best.startHour), ...hourNumbers(worst.startHour)],
    },
  ];
};

const purifier: Rule = ({ pm25, aqi, request }) => {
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

const coilsAndIncense: Rule = ({ request }) =>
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

const indoorSmoking: Rule = ({ request, sensitive }) =>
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

const cooking: Rule = ({ request }) => {
  switch (request.home.cookingFuel) {
    case "biomass":
      return [
        {
          id: "cooking",
          category: "alternative",
          title: "Move from wood or coal to LPG or induction",
          detail: "Solid-fuel cooking is the biggest indoor pollution source in Indian homes. LPG (PMUY connection) or an induction plate removes the smoke at the source.",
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
          detail: "Gas cooking adds fine particles and NO2. Use the chimney or exhaust fan, cook with lids, and keep the kitchen door closed to the bedrooms.",
          impact: "Keeps cooking emissions out of the rest of the home",
          numbers: [],
        },
      ];
    case "electric":
      return [];
  }
};

const commute: Rule = ({ request }) => {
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
      numbers: [commuteKmPerDay, commuteDaysPerWeek, change.percentSaved, change.weeklyKgSaved, change.yearlyKgSaved],
    },
  ];
};

const community: Rule = ({ aqi }) =>
  aqi.category.level >= POOR_LEVEL
    ? [
        {
          id: "community",
          category: "community",
          title: "Report open burning nearby",
          detail: "Garbage and leaf burning spikes local PM2.5 within minutes. Report it on CPCB's Sameer app or your city's grievance line, and ask your RWA to ban it during smog season.",
          impact: "One report can stop a source affecting the whole street",
          numbers: [],
        },
      ]
    : [];

/** Ordered registry: order sets display order. */
export const RULES: readonly Rule[] = [
  healthAdvisory,
  maskOutdoors,
  activityWindows,
  purifier,
  ventilationTiming,
  coilsAndIncense,
  indoorSmoking,
  cooking,
  commute,
  community,
];

/** Run every rule and return the facts in registry order. Ids are unique by construction. */
export function buildFacts(ctx: RuleContext): Fact[] {
  return RULES.flatMap((rule) => rule(ctx));
}
