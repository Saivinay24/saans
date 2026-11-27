import { categoryFor, subIndex } from "@/lib/domain/aqi";
import { PM25_BREAKPOINTS } from "@/lib/constants";
import { formatHour, hourOf, type HourlyPoint } from "@/lib/domain/windows";

interface Props {
  readonly points: readonly HourlyPoint[];
  readonly bestStart: string | null;
}

const HEIGHT = 120;
const BAR_GAP = 3;

/**
 * Next-24-hour PM2.5 as bars coloured by CPCB band, cleanest hour outlined.
 * Screen readers get a summary label plus the full data table.
 */
export function ForecastChart({ points, bestStart }: Props) {
  if (points.length === 0) return null;
  const max = Math.max(...points.map((p) => p.pm25), 1);
  const width = points.length * 14;
  const best = points.find((p) => p.time === bestStart);
  const summary = `PM2.5 forecast for the next ${points.length} hours, from ${Math.round(Math.min(...points.map((p) => p.pm25)))} to ${Math.round(max)} micrograms per cubic metre.${best ? ` Cleanest waking hour: ${formatHour(hourOf(best.time))}.` : ""}`;

  return (
    <figure className="forecast">
      <figcaption>Next 24 hours, PM2.5 (µg/m³)</figcaption>
      <svg viewBox={`0 0 ${width} ${HEIGHT + 18}`} role="img" aria-label={summary} preserveAspectRatio="none">
        {points.map((p, i) => {
          const h = Math.max(3, (p.pm25 / max) * HEIGHT);
          const x = i * 14 + BAR_GAP / 2;
          const color = categoryFor(subIndex(p.pm25, PM25_BREAKPOINTS)).color;
          const isBest = p.time === bestStart;
          const hour = hourOf(p.time);
          return (
            <g key={p.time}>
              <rect x={x} y={HEIGHT - h} width={14 - BAR_GAP} height={h} rx={3} fill={color} opacity={isBest ? 1 : 0.78} stroke={isBest ? "#1b2a33" : "none"} strokeWidth={isBest ? 2 : 0} />
              {hour % 6 === 0 && (
                <text x={x + 5} y={HEIGHT + 14} fontSize={9} textAnchor="middle" fill="#4a5a64">
                  {formatHour(hour).replace(" ", "")}
                </text>
              )}
            </g>
          );
        })}
      </svg>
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
