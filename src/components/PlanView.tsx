import type { ReactNode } from "react";
import { ForecastChart, GLOW } from "@/components/ForecastChart";
import { CheckIcon, ChevronIcon, ClockIcon, HeartIcon, HomeIcon, LeafIcon } from "@/components/Icons";
import type { FactCategory } from "@/lib/domain/recommendations";
import type { NarratedFact } from "@/lib/domain/verify";
import { formatHour, hourOf } from "@/lib/domain/windows";
import type { PlanResponse } from "@/lib/services/planService";

export type SectionId = "today" | "health" | "day" | "home" | "choices";

interface Section {
  readonly id: Exclude<SectionId, "today">;
  readonly label: string;
  readonly title: string;
  readonly categories: readonly FactCategory[];
  readonly icon: ReactNode;
}

export const SECTIONS: readonly Section[] = [
  { id: "health", label: "Health", title: "Protect your health", categories: ["health"], icon: <HeartIcon /> },
  { id: "day", label: "Your day", title: "Plan your day", categories: ["routine"], icon: <ClockIcon /> },
  { id: "home", label: "Home", title: "Cleaner air at home", categories: ["indoor"], icon: <HomeIcon /> },
  { id: "choices", label: "Choices", title: "Cleaner choices", categories: ["alternative", "community"], icon: <LeafIcon /> },
];

/** Facts belonging to a section, in rule order. */
export function factsFor(plan: PlanResponse, section: Section): NarratedFact[] {
  return plan.facts.filter((f) => section.categories.includes(f.category));
}

/** Sections that have something to say for this plan; the menu shows only these. */
export function availableSections(plan: PlanResponse): Section[] {
  return SECTIONS.filter((s) => factsFor(plan, s).length > 0);
}

/**
 * The three things to start with: the first action from the day, home and health sections
 * (skipping the general advisory, which the headline already covers).
 */
function topPicks(plan: PlanResponse): { fact: NarratedFact; section: Section }[] {
  const order: Section["id"][] = ["day", "home", "health", "choices"];
  const picks: { fact: NarratedFact; section: Section }[] = [];
  for (const id of order) {
    const section = SECTIONS.find((s) => s.id === id);
    if (!section) continue;
    const fact = factsFor(plan, section).find((f) => f.id !== "health-advisory");
    if (fact) picks.push({ fact, section });
    if (picks.length === 3) break;
  }
  return picks;
}

/** Headlines are titles: no closing full stop (Latin or danda), whatever the writer returned. */
export function asTitle(text: string): string {
  return text.trim().replace(/[.\u0964]+$/u, "");
}

/** Rule-text fallbacks are English; mark them so screen readers switch voice correctly. */
function FactItem({ fact }: { fact: NarratedFact }) {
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

function TrustLine({ plan }: { plan: PlanResponse }) {
  return (
    <p className={plan.aiVerified ? "trust ok" : "trust"} lang="en">
      {plan.aiVerified && <CheckIcon />}
      {plan.aiVerified
        ? "Written by Gemini. Every number was checked against the live data."
        : plan.aiUsed
          ? "Written by Gemini; lines that failed our number check use the verified wording instead."
          : "Showing the verified plan; the AI writer is unavailable right now."}
    </p>
  );
}

/** Today at a glance: the cleanest and worst waking hour with their PM2.5, and who the risk is for. */
function Glance({ plan }: { plan: PlanResponse }) {
  const pick = plan.cleanestHour;
  const riskFor = plan.aqi.category.level > 0 && plan.sensitive.length > 0 ? `With ${plan.sensitive[0]} at home` : "For everyone at home";
  return (
    <dl className="glance" lang="en">
      {pick && (
        <div>
          <dt>Cleanest hour</dt>
          <dd>
            <span className="glance-figure">{formatHour(pick.best.startHour)}</span>
            <span className="glance-meta">{pick.best.meanPm25} µg/m³</span>
          </dd>
        </div>
      )}
      {pick && (
        <div>
          <dt>Worst hour</dt>
          <dd>
            <span className="glance-figure">{formatHour(pick.worst.startHour)}</span>
            <span className="glance-meta">{pick.worst.meanPm25} µg/m³</span>
          </dd>
        </div>
      )}
      <div>
        <dt>Household risk</dt>
        <dd>
          <span className="glance-figure">{plan.risk.charAt(0).toUpperCase() + plan.risk.slice(1)}</span>
          <span className="glance-meta">{riskFor}</span>
        </dd>
      </div>
    </dl>
  );
}

interface Props {
  readonly plan: PlanResponse;
  readonly section?: SectionId;
  readonly onOpen?: (section: SectionId) => void;
}

/** Today: the answer first (air, forecast, headline, three picks). Other sections: that section's actions only. */
export function PlanView({ plan, section = "today", onOpen }: Props) {
  if (section !== "today") {
    const current = SECTIONS.find((s) => s.id === section);
    if (!current) return null;
    return (
      <article className="plan section-view" aria-labelledby="section-title">
        <section className="group">
          <h2 id="section-title" className="section-title">
            {current.icon}
            {current.title}
          </h2>
          <ul lang={plan.language}>
            {factsFor(plan, current).map((fact) => (
              <FactItem key={fact.id} fact={fact} />
            ))}
          </ul>
        </section>
        <TrustLine plan={plan} />
      </article>
    );
  }

  const observed = formatHour(hourOf(plan.observedAt));
  const picks = topPicks(plan);
  return (
    <article className="plan" aria-labelledby="plan-headline">
      <section className="air" style={{ ["--band" as string]: plan.aqi.category.color, ["--band-glow" as string]: GLOW[plan.aqi.category.level] ?? GLOW[0] }}>
        <div className="air-reading">
          <p className="aqi" aria-label={`Air quality index ${plan.aqi.value}, ${plan.aqi.category.label}`}>
            <span className="aqi-value">{plan.aqi.value}</span>
            <span className="aqi-band">{plan.aqi.category.label}</span>
          </p>
          <p className="air-meta">
            {plan.place.name}
            {plan.place.region ? `, ${plan.place.region}` : ""}. Reading at {observed}. PM2.5 {plan.pm25}, PM10 {plan.pm10} µg/m³.
          </p>
        </div>
        <ForecastChart points={plan.forecast} bestStart={plan.cleanestHour?.best.start ?? null} level={plan.aqi.category.level} />
      </section>

      <div className="today-grid">
        <header className="plan-head">
          <div className="head-text" lang={plan.language}>
            <h2 id="plan-headline" lang={plan.headlineSource === "rules" ? "en" : undefined}>
              {asTitle(plan.headline)}
            </h2>
            {plan.overview && <p>{plan.overview}</p>}
            <TrustLine plan={plan} />
          </div>
          <Glance plan={plan} />
        </header>

        {picks.length > 0 && (
          <section className="picks" aria-labelledby="picks-title">
            <h3 id="picks-title">Start with these</h3>
            <ol>
              {picks.map(({ fact, section: s }) => (
                <li key={fact.id} className="pick" lang={fact.source === "rules" ? "en" : plan.language}>
                  <button type="button" onClick={() => onOpen?.(s.id)} aria-label={`${fact.title}. Open ${s.label}`}>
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
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </article>
  );
}
