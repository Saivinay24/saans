import type { ReactNode } from "react";
import { ForecastChart } from "@/components/ForecastChart";
import { CheckIcon, ClockIcon, HeartIcon, HomeIcon, LeafIcon } from "@/components/Icons";
import type { FactCategory } from "@/lib/domain/recommendations";
import type { NarratedFact } from "@/lib/domain/verify";
import { formatHour, hourOf } from "@/lib/domain/windows";
import type { PlanResponse } from "@/lib/services/planService";

const GROUPS: { title: string; categories: FactCategory[]; icon: ReactNode }[] = [
  { title: "Protect your health", categories: ["health"], icon: <HeartIcon /> },
  { title: "Plan your day", categories: ["routine"], icon: <ClockIcon /> },
  { title: "Cleaner air at home", categories: ["indoor"], icon: <HomeIcon /> },
  { title: "Cleaner choices", categories: ["alternative", "community"], icon: <LeafIcon /> },
];

/** Rule-text fallbacks are English; mark them so screen readers switch voice correctly. */
function FactItem({ fact }: { fact: NarratedFact }) {
  return (
    <li className="fact" lang={fact.source === "rules" ? "en" : undefined}>
      <h4>{fact.title}</h4>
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

/** The plan: today's air and the day ribbon, then grouped actions with their impact. */
export function PlanView({ plan }: { plan: PlanResponse }) {
  const observed = formatHour(hourOf(plan.observedAt));
  return (
    <article className="plan" aria-labelledby="plan-headline">
      <section className="air" style={{ ["--band" as string]: plan.aqi.category.color }}>
        <div className="air-top">
          <p className="aqi" aria-label={`Air quality index ${plan.aqi.value}, ${plan.aqi.category.label}`}>
            <span className="aqi-value">{plan.aqi.value}</span>
            <span className="aqi-band">
              <span className="swatch" aria-hidden="true" />
              {plan.aqi.category.label}
            </span>
          </p>
          <dl className="air-facts">
            <div>
              <dt>Where</dt>
              <dd>{plan.place.name}{plan.place.region ? `, ${plan.place.region}` : ""}</dd>
            </div>
            <div>
              <dt>Now ({observed})</dt>
              <dd>PM2.5 {plan.pm25}, PM10 {plan.pm10} µg/m³</dd>
            </div>
            <div>
              <dt>Risk at home</dt>
              <dd className="risk">{plan.risk}</dd>
            </div>
          </dl>
        </div>
        <ForecastChart points={plan.forecast} bestStart={plan.cleanestHour?.best.start ?? null} />
      </section>

      <header className="plan-head" lang={plan.language}>
        <h2 id="plan-headline" lang={plan.headlineSource === "rules" ? "en" : undefined}>
          {plan.headline}
        </h2>
        {plan.overview && <p>{plan.overview}</p>}
        <p className={plan.aiVerified ? "trust ok" : "trust"} lang="en">
          {plan.aiVerified && <CheckIcon />}
          {plan.aiVerified
            ? "Written by Gemini. Every number was checked against the live data."
            : plan.aiUsed
              ? "Written by Gemini; lines that failed our number check use the verified wording instead."
              : "Showing the verified plan; the AI writer is unavailable right now."}
        </p>
      </header>

      <div className="groups">
        {GROUPS.map((group) => {
          const facts = plan.facts.filter((f) => group.categories.includes(f.category));
          if (facts.length === 0) return null;
          return (
            <section key={group.title} className="group">
              <h3>
                {group.icon}
                {group.title}
              </h3>
              <ul lang={plan.language}>
                {facts.map((fact) => (
                  <FactItem key={fact.id} fact={fact} />
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </article>
  );
}
