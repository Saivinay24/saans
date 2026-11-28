/** Hours of the local day: reading one from a wall-clock time, and writing it the way every fact does. */

/** Local hour (0-23) of a wall-clock ISO string, without timezone conversion. */
export function hourOf(isoLocal: string): number {
  return Number(isoLocal.slice(11, 13));
}

/** "7 AM", "12 PM": the format used in every fact so the verifier can match hours. */
export function formatHour(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  const suffix = h < 12 ? "AM" : "PM";
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return `${twelve} ${suffix}`;
}

/** Both hour spellings (24 h and 12 h) so an AI writing "19:00" or "7 PM" is still grounded. */
export function hourNumbers(hour: number): number[] {
  const h = ((hour % 24) + 24) % 24;
  return [h, h % 12 === 0 ? 12 : h % 12];
}
