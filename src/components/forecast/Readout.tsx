/** The label above the chart: the hovered hour's reading, or the cleanest hour when nothing is hovered. */
import { formatHour, hourOf, type HourlyPoint } from "@/lib/domain/windows";
import { categoryFor, subIndex } from "@/lib/domain/aqi";
import { PM25_BREAKPOINTS } from "@/lib/constants";
import { W } from "./geometry";
import { levelOf } from "./palette";

/**
 * Ref that pins a readout above chart x. Set through CSSOM, which the strict style CSP allows
 * (a style attribute would need 'unsafe-inline').
 */
const pinAt = (x: number) => (el: HTMLElement | null) => {
  el?.style.setProperty("--x", `${(x / W) * 100}%`);
};

interface Props {
  readonly hovered?: { readonly point: HourlyPoint; readonly x: number };
  readonly best?: { readonly point: HourlyPoint; readonly x: number };
}

/** Visual only: screen readers get the chart summary and the data table instead. */
export function Readout({ hovered, best }: Props) {
  if (hovered) {
    const { point, x } = hovered;
    return (
      <p className="readout" ref={pinAt(x)} aria-hidden="true">
        <strong>{Math.round(point.pm25)}</strong> µg/m³ at {formatHour(hourOf(point.time))}
        <span data-level={levelOf(point.pm25)}>
          {" "}
          {categoryFor(subIndex(point.pm25, PM25_BREAKPOINTS)).label}
        </span>
      </p>
    );
  }
  if (!best) return null;
  return (
    <p className="readout best-label" ref={pinAt(best.x)} aria-hidden="true">
      Cleanest {formatHour(hourOf(best.point.time))}
    </p>
  );
}
