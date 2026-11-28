/**
 * Imports only flow downward through the layers (app -> components -> lib/services -> lib/domain), so the
 * domain core stays pure and testable and the Gemini key can never reach the browser.
 */
import { expect, it } from "vitest";
import { SOURCE, type RepoFile } from "../helpers/repo";

/** The `@/` imports of a file, and whether each one is type-only. */
const imports = (text: string) =>
  [...text.matchAll(/^import\s+(type\s+)?[^;]*?from\s+"(@\/[^"]+)";/gms)].map((m) => ({
    typeOnly: Boolean(m[1]),
    from: m[2] ?? "",
  }));

/** The source files under `src/<prefix>`. */
const inDir = (prefix: string): RepoFile[] =>
  SOURCE.filter((file) => file.path.startsWith(`src/${prefix}`));

/** "path: import" for every import in `files` that `forbidden` matches. */
const violations = (
  files: readonly RepoFile[],
  forbidden: (from: string, typeOnly: boolean) => boolean,
) =>
  files.flatMap((file) =>
    imports(file.text)
      .filter((i) => forbidden(i.from, i.typeOnly))
      .map((i) => `${file.path}: ${i.from}`),
  );

it("lib never imports UI code", () => {
  expect(violations(inDir("lib/"), (from) => /^@\/(components|app)\//.test(from))).toEqual([]);
});

it("the domain core does no I/O: no services, HTTP or config", () => {
  const io = (from: string) => /^@\/lib\/(services|http|config)/.test(from);
  expect(violations(inDir("lib/domain/"), io)).toEqual([]);
});

it("components use server modules for their types only", () => {
  const server = (from: string, typeOnly: boolean) =>
    !typeOnly && /^@\/lib\/(services|http|config)/.test(from);
  expect(violations(inDir("components/"), server)).toEqual([]);
});

it("every module that touches the Gemini key is marked server-only, so it can never ship to the browser", () => {
  const touching = SOURCE.filter((file) => file.text.includes("GEMINI_API_KEY"));
  expect(touching.length).toBeGreaterThan(0);
  expect(
    touching.filter((file) => !file.text.includes('import "server-only"')).map((f) => f.path),
  ).toEqual([]);
});
