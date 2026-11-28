/** Runs axe-core on rendered markup and lists violations as "rule: count" strings. */
import axe from "axe-core";

/** Every axe violation in the container; colour contrast needs real layout, so it is checked in the browser instead. */
export async function violations(container: HTMLElement): Promise<string[]> {
  const result = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
  return result.violations.map((v) => `${v.id}: ${v.nodes.length}`);
}
