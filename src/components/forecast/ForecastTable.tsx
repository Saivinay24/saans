/** The chart's data as a table for screen readers: every hour, never only a picture. */
import { formatHour, hourOf, type HourlyPoint } from "@/lib/domain/windows";

/** The chart's data as a visually hidden table, so screen readers get every hour's PM2.5. */
export function ForecastTable({ points }: { readonly points: readonly HourlyPoint[] }) {
  return (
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
  );
}
