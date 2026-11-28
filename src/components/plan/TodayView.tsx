/** Today: the answer first. The air card and forecast, the headline with the glance strip, three picks. */
import { ForecastChart } from "@/components/forecast/ForecastChart";
import { formatHour, hourOf } from "@/lib/domain/windows";
import type { PlanResponse } from "@/lib/services/planService";
import { Glance, TrustLine } from "./parts";
import { Picks } from "./Picks";
import { asTitle, type SectionId } from "./sections";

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

/** The Today overview: headline, air card, today at a glance and the top picks from each section. */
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
