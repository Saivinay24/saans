/** Reads the repository for the convention tests: every source, test and stylesheet file with its text and size. */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";

/** A file as the conventions see it: its path from the repository root, its text and its size in bytes. */
export interface RepoFile {
  readonly path: string;
  readonly text: string;
  readonly bytes: number;
}

const ROOT = join(__dirname, "../..");

/** Every file under `dir` (relative to the root) whose extension is in `extensions`. */
export function filesIn(dir: string, extensions: readonly string[]): RepoFile[] {
  const walk = (path: string): string[] =>
    statSync(path).isDirectory()
      ? readdirSync(path).flatMap((name) => walk(join(path, name)))
      : [path];
  return walk(join(ROOT, dir))
    .filter((path) => extensions.includes(extname(path)))
    .map((path) => {
      const text = readFileSync(path, "utf8");
      return { path: relative(ROOT, path), text, bytes: Buffer.byteLength(text) };
    });
}

/** The app's TypeScript modules. */
export const SOURCE = filesIn("src", [".ts", ".tsx"]);
/** The test suite, its helpers and stubs. */
export const TESTS = filesIn("tests", [".ts", ".tsx"]);
/** The stylesheets. */
export const STYLES = filesIn("src", [".css"]);
