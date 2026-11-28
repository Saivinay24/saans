/** Narrows a value a test expects to exist, failing loudly instead of asserting with `!` or a cast. */

/** The value, or a thrown error naming what was missing. */
export function must<T>(value: T | null | undefined, what = "value"): T {
  if (value === null || value === undefined) throw new Error(`expected ${what} to exist`);
  return value;
}
