/** The plan on screen. Today shows the answer first; every other section shows only its own actions. */
import type { PlanResponse } from "@/lib/services/planService";
import { FactItem, TrustLine } from "./parts";
import { factsFor, SECTIONS, type Section, type SectionId } from "./sections";
import { TodayView } from "./TodayView";

interface Props {
  readonly plan: PlanResponse;
  readonly section?: SectionId;
  readonly onOpen?: (section: SectionId) => void;
}

/** One section's actions, written in the plan's language, with the trust line under them. */
function SectionView({
  plan,
  section,
}: {
  readonly plan: PlanResponse;
  readonly section: Section;
}) {
  return (
    <article className="plan section-view" aria-labelledby="section-title">
      <section className="group">
        <h2 id="section-title" className="section-title">
          {section.icon}
          {section.title}
        </h2>
        <ul lang={plan.language}>
          {factsFor(plan, section).map((fact) => (
            <FactItem key={fact.id} fact={fact} />
          ))}
        </ul>
      </section>
      <TrustLine plan={plan} />
    </article>
  );
}

/** The plan: the Today overview, or one section's facts. */
export function PlanView({ plan, section = "today", onOpen }: Props) {
  if (section === "today") return <TodayView plan={plan} onOpen={onOpen} />;
  const current = SECTIONS.find((s) => s.id === section);
  return current ? <SectionView plan={plan} section={current} /> : null;
}
