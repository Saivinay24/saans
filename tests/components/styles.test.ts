/**
 * The stylesheet is part of the contract: band colours and haze density live in CSS (keyed on data-level)
 * so the strict style CSP holds. These checks keep tokens.css equal to the TypeScript sources of truth,
 * and keep the stylesheet split into small, documented area files.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AQI_CATEGORIES } from "@/lib/domain/aqi";
import { GLOW } from "@/components/forecast/palette";
import { SMOG_DENSITY } from "@/components/SmogLayer";

const STYLES = join(__dirname, "../../src/styles");
const tokens = readFileSync(join(STYLES, "tokens.css"), "utf8");

/** The custom properties declared in the `[data-level="<level>"]` block of tokens.css. */
function levelBlock(level: string): Record<string, string> {
  const body = tokens.match(new RegExp(`\\[data-level="${level}"\\]\\s*\\{([^}]*)\\}`))?.[1] ?? "";
  return Object.fromEntries(
    [...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1] ?? "", (m[2] ?? "").trim()]),
  );
}

describe("band tokens", () => {
  it.each(AQI_CATEGORIES.map((c) => [c.level, c]))(
    "level %i matches the CPCB colour, glow and haze density",
    (level, category) => {
      const block = levelBlock(String(level));
      expect(block["--band"]).toBe(category.color);
      expect(block["--band-glow"]).toBe(GLOW[level]);
      expect(Number(block["--smog-density"])).toBe(SMOG_DENSITY[level]);
    },
  );

  it("before any plan the haze is clear", () => {
    expect(levelBlock("none")["--smog-density"]).toBe("0");
  });
});

describe("stylesheet structure", () => {
  const files = readdirSync(STYLES).filter((f) => f.endsWith(".css"));
  const entry = readFileSync(join(__dirname, "../../src/app/globals.css"), "utf8");

  it("imports every area file exactly once", () => {
    for (const f of files) expect(entry.split(`../styles/${f}`).length - 1).toBe(1);
  });

  it.each(files)("%s opens with a comment saying what it owns and stays small", (f) => {
    const css = readFileSync(join(STYLES, f), "utf8");
    expect(css.trimStart().startsWith("/*")).toBe(true);
    expect(css.length).toBeLessThan(6 * 1024);
  });
});
