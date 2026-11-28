/**
 * Codebase conventions, checked on every run so they cannot drift:
 * each source file says what it is for, and imports only flow downward through the layers
 * (app -> components -> lib/services -> lib/domain), so the domain core stays pure and testable.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "../../src");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

const files = sourceFiles(SRC).map((path) => ({
  path: relative(SRC, path),
  text: readFileSync(path, "utf8"),
}));
const imports = (text: string) =>
  [...text.matchAll(/^import\s+(type\s+)?[^;]*?from\s+"(@\/[^"]+)";/gms)].map((m) => ({
    typeOnly: Boolean(m[1]),
    from: m[2] ?? "",
  }));

describe("every source file", () => {
  it.each(files.map((f) => [f.path, f.text]))(
    "%s opens with a comment saying what it is for",
    (_, text) => {
      const body = text.replace(/^"use client";\s*/, "");
      expect(body.startsWith("/*") || body.startsWith("//")).toBe(true);
    },
  );
});

describe("layers", () => {
  const inDir = (prefix: string) => files.filter((f) => f.path.startsWith(prefix));

  it("lib never imports UI code", () => {
    for (const f of inDir("lib/"))
      expect(
        imports(f.text).filter((i) => /^@\/(components|app)\//.test(i.from)),
        f.path,
      ).toEqual([]);
  });

  it("the domain core does no I/O: no services, HTTP or config", () => {
    for (const f of inDir("lib/domain/"))
      expect(
        imports(f.text).filter((i) => /^@\/lib\/(services|http|config)/.test(i.from)),
        f.path,
      ).toEqual([]);
  });

  it("components use server modules for their types only", () => {
    for (const f of inDir("components/")) {
      const runtime = imports(f.text).filter(
        (i) => !i.typeOnly && /^@\/lib\/(services|http|config)/.test(i.from),
      );
      expect(runtime, f.path).toEqual([]);
    }
  });

  it("every module that touches the Gemini key is marked server-only, so it can never ship to the browser", () => {
    const touching = files.filter((x) => x.text.includes("GEMINI_API_KEY"));
    expect(touching.length).toBeGreaterThan(0);
    for (const f of touching) expect(f.text, f.path).toContain('import "server-only"');
  });
});
