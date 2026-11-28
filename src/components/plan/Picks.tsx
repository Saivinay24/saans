/** The three picks on Today: one action from each section, each a button that opens where it came from. */
import { ChevronIcon } from "@/components/Icons";
import type { NarratedFact } from "@/lib/domain/verify";
import type { PlanResponse } from "@/lib/services/planService";
import { topPicks, type Section, type SectionId } from "./sections";

interface PickProps {
  readonly fact: NarratedFact;
  readonly section: Section;
  readonly onOpen?: (section: SectionId) => void;
}

/** One pick: its section's icon, the action and its impact; pressing it opens that section. */
function PickButton({ fact, section: s, onOpen }: PickProps) {
  return (
    <button
      type="button"
      onClick={() => onOpen?.(s.id)}
      aria-label={`${fact.title}. Open ${s.label}`}
    >
      <span className="pick-icon" aria-hidden="true">
        {s.icon}
      </span>
      <span className="pick-text">
        <span className="pick-title">{fact.title}</span>
        {fact.impact && <span className="pick-impact">{fact.impact}</span>}
      </span>
      <span className="pick-go" aria-hidden="true">
        <ChevronIcon />
      </span>
    </button>
  );
}

/** Three actions to start with; each opens the section it comes from. */
export function Picks({
  plan,
  onOpen,
}: {
  readonly plan: PlanResponse;
} & { readonly onOpen?: (section: SectionId) => void }) {
  const picks = topPicks(plan);
  if (picks.length === 0) return null;
  return (
    <section className="picks" aria-labelledby="picks-title">
      <h3 id="picks-title">Start with these</h3>
      <ol>
        {picks.map(({ fact, section: s }) => (
          <li key={fact.id} className="pick" lang={fact.source === "rules" ? "en" : plan.language}>
            <PickButton fact={fact} section={s} onOpen={onOpen} />
          </li>
        ))}
      </ol>
    </section>
  );
}
