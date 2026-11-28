/**
 * Holds every file to the conventions CODE_QUALITY.md states: an opening comment naming its one job, a doc
 * comment on every export, and a size small enough to read in one sitting. Line and function limits are
 * in eslint.config.mjs.
 */
import { expect, it } from "vitest";
import { SOURCE, STYLES, TESTS, type RepoFile } from "../helpers/repo";

/** The paths of the files for which `fails` is true. */
const failing = (files: readonly RepoFile[], fails: (file: RepoFile) => boolean): string[] =>
  files.filter(fails).map((file) => file.path);

/** The text after an optional "use client" directive. */
const body = ({ text }: RepoFile): string => text.replace(/^"use client";\s*/, "");

/** True when some export of the file has no doc comment directly above it. */
function hasUndocumentedExport({ text }: RepoFile): boolean {
  const lines = text.split("\n");
  return lines.some(
    (line, i) =>
      /^export (?!\{.*\} from|\* from)/.test(line) && !(lines[i - 1] ?? "").trim().endsWith("*/"),
  );
}

it("finds the whole tree, not an empty listing", () => {
  expect(SOURCE.length).toBeGreaterThan(60);
  expect(TESTS.length).toBeGreaterThan(25);
  expect(STYLES.length).toBeGreaterThan(5);
});

it("opens every source and test file with a comment saying what its one job is", () => {
  expect(failing([...SOURCE, ...TESTS], (file) => !body(file).startsWith("/**"))).toEqual([]);
});

it("opens every stylesheet with a comment saying what it styles", () => {
  expect(failing(STYLES, (file) => !file.text.startsWith("/*"))).toEqual([]);
});

it("documents every export of the app and of the test helpers", () => {
  const helpers = TESTS.filter(
    (file) => !file.path.endsWith(".test.ts") && !file.path.endsWith(".test.tsx"),
  );
  expect(failing([...SOURCE, ...helpers], hasUndocumentedExport)).toEqual([]);
});

it("keeps every source module under 3.5 KB and every test file under 4 KB", () => {
  expect(failing(SOURCE, (file) => file.bytes > 3500)).toEqual([]);
  expect(failing(TESTS, (file) => file.bytes > 4000)).toEqual([]);
});

it("keeps every stylesheet under 4 KB", () => {
  expect(failing(STYLES, (file) => file.bytes > 4000)).toEqual([]);
});
