/** The plan's sections and which facts each one shows. Pure selection logic plus each section's icon. */
import type { ReactNode } from "react";
import { ClockIcon, HeartIcon, HomeIcon, LeafIcon } from "@/components/Icons";
import type { FactCategory } from "@/lib/domain/recommendations";
import type { NarratedFact } from "@/lib/domain/verify";
import type { PlanResponse } from "@/lib/services/planService";

/** The Today overview or one of the four plan sections. */
export type SectionId = "today" | "health" | "day" | "home" | "choices";

/** A plan section: its menu label, heading, the fact categories it shows and its icon. */
export interface Section {
  readonly id: Exclude<SectionId, "today">;
  readonly label: string;
  readonly title: string;
  readonly categories: readonly FactCategory[];
  readonly icon: ReactNode;
}

/** The four plan sections, in menu order. */
export const SECTIONS: readonly Section[] = [
  {
    id: "health",
    label: "Health",
    title: "Protect your health",
    categories: ["health"],
    icon: <HeartIcon />,
  },
  {
    id: "day",
    label: "Your day",
    title: "Plan your day",
    categories: ["routine"],
    icon: <ClockIcon />,
  },
  {
    id: "home",
    label: "Home",
    title: "Cleaner air at home",
    categories: ["indoor"],
    icon: <HomeIcon />,
  },
  {
    id: "choices",
    label: "Choices",
    title: "Cleaner choices",
    categories: ["alternative", "community"],
    icon: <LeafIcon />,
  },
];

/** Facts belonging to a section, in rule order. */
export function factsFor(plan: PlanResponse, section: Section): NarratedFact[] {
  return plan.facts.filter((f) => section.categories.includes(f.category));
}

/** Sections that have something to say for this plan; the menu shows only these. */
export function availableSections(plan: PlanResponse): Section[] {
  return SECTIONS.filter((s) => factsFor(plan, s).length > 0);
}

/** Order the Today picks are drawn from: what to do today, then the home, then health, then choices. */
const PICK_ORDER: ReadonlyArray<Section["id"]> = ["day", "home", "health", "choices"];
const PICKS = 3;

/**
 * The three things to start with: the first action from the day, home and health sections
 * (skipping the general advisory, which the headline already covers).
 */
export function topPicks(plan: PlanResponse): Array<{ fact: NarratedFact; section: Section }> {
  return PICK_ORDER.flatMap((id) => SECTIONS.filter((s) => s.id === id))
    .flatMap((section) => {
      const fact = factsFor(plan, section).find((f) => f.id !== "health-advisory");
      return fact ? [{ fact, section }] : [];
    })
    .slice(0, PICKS);
}

/** Headlines are titles: no closing full stop (Latin or danda), whatever the writer returned. */
export function asTitle(text: string): string {
  return text.trim().replace(/[.।]+$/u, "");
}
