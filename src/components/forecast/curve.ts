/** The smooth line through the forecast: a monotone cubic that never overshoots the data. */

/** A point in SVG user units. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Consecutive pairs: [a, b, c] gives [[a, b], [b, c]]. */
export function pairs<T>(items: readonly T[]): Array<readonly [T, T]> {
  const out: Array<readonly [T, T]> = [];
  let prev: { readonly value: T } | null = null;
  for (const value of items) {
    if (prev) out.push([prev.value, value]);
    prev = { value };
  }
  return out;
}

/** Fritsch-Carlson tangents: zero at a local extreme, so the curve never overshoots the data. */
function tangents(
  segments: ReadonlyArray<{ readonly dx: number; readonly slope: number }>,
): number[] {
  const first = segments[0];
  const last = segments[segments.length - 1];
  if (!first || !last) return [];
  const inner = pairs(segments).map(([l, r]) =>
    l.slope * r.slope <= 0
      ? 0
      : (3 * (l.dx + r.dx)) / ((2 * r.dx + l.dx) / l.slope + (r.dx + 2 * l.dx) / r.slope),
  );
  return [first.slope, ...inner, last.slope];
}

/** Monotone cubic path through the points: smooth, and never invents a peak the data does not have. */
export function monotonePath(points: readonly Point[]): string {
  const [start] = points;
  if (!start) return "";
  const segments = pairs(points).map(([a, b]) => ({
    a,
    b,
    dx: b.x - a.x,
    slope: (b.y - a.y) / (b.x - a.x),
  }));
  const t = tangents(segments);
  const curves = segments.map(({ a, b, dx }, i) => {
    const h = dx / 3;
    return ` C${a.x + h},${a.y + h * (t[i] ?? 0)} ${b.x - h},${b.y - h * (t[i + 1] ?? 0)} ${b.x},${b.y}`;
  });
  return `M${start.x},${start.y}${curves.join("")}`;
}
