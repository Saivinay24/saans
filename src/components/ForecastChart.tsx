import { categoryFor, subIndex } from "@/lib/domain/aqi";
import { PM25_BREAKPOINTS } from "@/lib/constants";
import { formatHour, hourOf, type HourlyPoint } from "@/lib/domain/windows";

interface Props {
  readonly points: readonly HourlyPoint[];
  readonly bestStart: string | null;
}

/**
 * The day ribbon: the next 24 hours as one continuous strip of CPCB band colours,
 * flags on the cleanest waking hour and the worst hour. Plain HTML/CSS so it stays crisp at any width.
 * Screen readers get a summary label plus the full data table.
 */
export function ForecastChart({ points, bestStart }: Props) {
  if (points.length === 0) return null;
  const values = points.map((p) => p.pm25);
  const max = Math.max(...values, 1);
  const bestIndex = points.findIndex((p) => p.time === bestStart);
  const worstIndex = values.indexOf(Math.max(...values));
  const best = bestIndex >= 0 ? points[bestIndex] : undefined;
  const worst = points[worstIndex];
  const summary = `PM2.5 forecast for the next ${points.length} hours, from ${Math.round(Math.min(...values))} to ${Math.round(max)} micrograms per cubic metre.${best ? ` Cleanest waking hour: ${formatHour(hourOf(best.time))}.` : ""}`;
  const at = (index: number) => `${((index + 0.5) / points.length) * 100}%`;
  const edge = (index: number) => (index < 3 ? "start" : index > points.length - 4 ? "end" : "mid");

  return (
    <figure className="ribbon">
      <figcaption>
        <span>Next 24 hours</span>
        <span className="unit">PM2.5, µg/m³</span>
      </figcaption>
      <div className="ribbon-body" role="img" aria-label={summary}>
        <div className="flags" aria-hidden="true">
          {best && (
            <span className={`flag best ${edge(bestIndex)}`} style={{ left: at(bestIndex) }}>
              Cleanest {formatHour(hourOf(best.time))}
            </span>
          )}
          {worst && worstIndex !== bestIndex && (
            <span className={`flag worst ${edge(worstIndex)}`} style={{ left: at(worstIndex) }}>
              Worst {formatHour(hourOf(worst.time))}
            </span>
          )}
        </div>
        <div className="strip" aria-hidden="true">
          {points.map((p) => (
            <span key={p.time} style={{ background: categoryFor(subIndex(p.pm25, PM25_BREAKPOINTS)).color }} />
          ))}
          {best && <i className="pin best" style={{ left: at(bestIndex) }} />}
          {worst && worstIndex !== bestIndex && <i className="pin worst" style={{ left: at(worstIndex) }} />}
        </div>
        <div className="ticks" aria-hidden="true">
          {points.map((p, i) =>
            hourOf(p.time) % 6 === 0 ? (
              <span key={p.time} style={{ left: at(i) }}>
                {formatHour(hourOf(p.time))}
              </span>
            ) : null,
          )}
        </div>
      </div>
      <table className="visually-hidden">
        <caption>Hourly PM2.5 forecast</caption>
        <thead>
          <tr>
            <th scope="col">Hour</th>
            <th scope="col">PM2.5 µg/m³</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.time}>
              <td>{formatHour(hourOf(p.time))}</td>
              <td>{Math.round(p.pm25)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
