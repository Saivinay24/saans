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

/** A segment between two points: its width and slope. */
interface Segment {
  readonly dx: number;
  readonly slope: number;
}

/**
 * Fritsch-Carlson tangent at a point from the segments either side: zero at a local extreme, so the curve
 * never overshoots the data; an end point takes its one segment's slope, a lone point is flat.
 */
function tangentAt(left: Segment | undefined, right: Segment | undefined): number {
  if (!left || !right) return (left ?? right)?.slope ?? 0;
  if (left.slope * right.slope <= 0) return 0;
  return (
    (3 * (left.dx + right.dx)) /
    ((2 * right.dx + left.dx) / left.slope + (right.dx + 2 * left.dx) / right.slope)
  );
}

/** Monotone cubic path through the points: smooth, and never invents a peak the data does not have. */
export function monotonePath(points: readonly Point[]): string {
  const [start] = points;
  if (!start) return "";
  const segments = pairs(points).map(([a, b]) => ({
    dx: b.x - a.x,
    slope: (b.y - a.y) / (b.x - a.x),
  }));
  const nodes = points.map((p, i) => ({ ...p, t: tangentAt(segments[i - 1], segments[i]) }));
  const curves = pairs(nodes).map(([a, b]) => {
    const h = (b.x - a.x) / 3;
    return ` C${a.x + h},${a.y + h * a.t} ${b.x - h},${b.y - h * b.t} ${b.x},${b.y}`;
  });
  return `M${start.x},${start.y}${curves.join("")}`;
}
