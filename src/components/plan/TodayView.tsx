/** Today: the answer first. The air card and forecast, the headline with the glance strip, three picks. */
import { ForecastChart } from "@/components/forecast/ForecastChart";
import { ChevronIcon } from "@/components/Icons";
import { formatHour, hourOf } from "@/lib/domain/windows";
import type { PlanResponse } from "@/lib/services/planService";
import { Glance, TrustLine } from "./parts";
import { asTitle, topPicks, type Section, type SectionId } from "./sections";
import type { NarratedFact } from "@/lib/domain/verify";

type PlanProps = { readonly plan: PlanResponse };

/** Today's index in the CPCB band colour (set from data-level), the reading, and the 24-hour forecast. */
function AirCard({ plan }: PlanProps) {
  const { aqi, place } = plan;
  return (
    <section className="air" data-level={aqi.category.level}>
      <div className="air-reading">
        <p className="aqi" aria-label={`Air quality index ${aqi.value}, ${aqi.category.label}`}>
          <span className="aqi-value">{aqi.value}</span>
          <span className="aqi-band">{aqi.category.label}</span>
        </p>
        <p className="air-meta">
          {place.name}
          {place.region ? `, ${place.region}` : ""}. Reading at{" "}
          {formatHour(hourOf(plan.observedAt))}. PM2.5 {plan.pm25}, PM10 {plan.pm10} µg/m³.
        </p>
      </div>
      <ForecastChart
        points={plan.forecast}
        bestStart={plan.cleanestHour?.best.start ?? null}
        level={aqi.category.level}
      />
    </section>
  );
}

/** The headline as a title, the overview, who wrote it, and the glance strip. */
function PlanHead({ plan }: PlanProps) {
  return (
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
  );
}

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
function Picks({ plan, onOpen }: PlanProps & { readonly onOpen?: (section: SectionId) => void }) {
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

export function TodayView({
  plan,
  onOpen,
}: PlanProps & { readonly onOpen?: (section: SectionId) => void }) {
  return (
    <article className="plan" aria-labelledby="plan-headline">
      <AirCard plan={plan} />
      <div className="today-grid">
        <PlanHead plan={plan} />
        <Picks plan={plan} onOpen={onOpen} />
      </div>
    </article>
  );
}
