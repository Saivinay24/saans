/** Small pieces both plan views share: one fact, the trust line, and the at-a-glance strip. */
import type { ReactNode } from "react";
import { CheckIcon } from "@/components/Icons";
import type { NarratedFact } from "@/lib/domain/verify";
import { formatHour } from "@/lib/domain/windows";
import type { PlanResponse } from "@/lib/services/planService";

/** Rule-text fallbacks are English; mark them so screen readers switch voice correctly. */
export function FactItem({ fact }: { readonly fact: NarratedFact }) {
  return (
    <li className="fact" lang={fact.source === "rules" ? "en" : undefined}>
      <h3>{fact.title}</h3>
      <p>{fact.explanation}</p>
      {fact.impact && (
        <p className="impact">
          <span className="visually-hidden">Impact: </span>
          {fact.impact}
        </p>
      )}
    </li>
  );
}

/** Who wrote the words on screen, and whether every number in them passed the check. */
export function trustText(plan: Pick<PlanResponse, "aiVerified" | "aiUsed">): string {
  if (plan.aiVerified) return "Written by Gemini. Every number was checked against the live data.";
  if (plan.aiUsed)
    return "Written by Gemini; lines that failed our number check use the verified wording instead.";
  return "Showing the verified plan; the AI writer is unavailable right now.";
}

/** The trust line under the headline, with a tick when every number passed the check. */
export function TrustLine({ plan }: { readonly plan: PlanResponse }) {
  return (
    <p className={plan.aiVerified ? "trust ok" : "trust"} lang="en">
      {plan.aiVerified && <CheckIcon />}
      {trustText(plan)}
    </p>
  );
}

function GlanceItem({
  term,
  figure,
  meta,
}: {
  readonly term: string;
  readonly figure: string;
  readonly meta: ReactNode;
}) {
  return (
    <div>
      <dt>{term}</dt>
      <dd>
        <span className="glance-figure">{figure}</span>
        <span className="glance-meta">{meta}</span>
      </dd>
    </div>
  );
}

/** Today at a glance: the cleanest and worst waking hour with their PM2.5, and who the risk is for. */
export function Glance({ plan }: { readonly plan: PlanResponse }) {
  const pick = plan.cleanestHour;
  const riskFor =
    plan.aqi.category.level > 0 && plan.sensitive.length > 0
      ? `With ${plan.sensitive[0]} at home`
      : "For everyone at home";
  return (
    <dl className="glance" lang="en">
      {pick && (
        <GlanceItem
          term="Cleanest hour"
          figure={formatHour(pick.best.startHour)}
          meta={<>{pick.best.meanPm25} µg/m³</>}
        />
      )}
      {pick && (
        <GlanceItem
          term="Worst hour"
          figure={formatHour(pick.worst.startHour)}
          meta={<>{pick.worst.meanPm25} µg/m³</>}
        />
      )}
      <GlanceItem
        term="Household risk"
        figure={plan.risk.charAt(0).toUpperCase() + plan.risk.slice(1)}
        meta={riskFor}
      />
    </dl>
  );
}
