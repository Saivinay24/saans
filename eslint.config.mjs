/**
 * Lint configuration: Next's core-web-vitals rules, typescript-eslint's strict type-checked rules, and the
 * size and safety limits CODE_QUALITY.md states, applied to source and tests alike, with inline
 * suppressions switched off. `npm run lint` allows zero warnings.
 */
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import tseslint from "typescript-eslint";

/** The size limits every source and test file is held to. */
const SIZE_LIMITS = {
  "max-lines": ["error", { max: 110, skipBlankLines: true, skipComments: true }],
  "max-lines-per-function": ["error", { max: 30, skipBlankLines: true, skipComments: true }],
  complexity: ["error", 8],
  "max-depth": ["error", 3],
  "max-params": ["error", 3],
};

/** Type-aware files: everything TypeScript in the app and its tests. */
const TYPED = ["src/**/*.{ts,tsx}", "tests/**/*.{ts,tsx}"];

const config = [
  { ignores: [".next/**", "node_modules/**", "coverage/**", "next-env.d.ts"] },
  { linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: "error" } },
  ...nextVitals,
  ...nextTs,
  ...tseslint.configs.strictTypeChecked.map((block) => ({ ...block, files: TYPED })),
  {
    files: TYPED,
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      ...SIZE_LIMITS,
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      // React handlers are written `onClick={() => setOpen(false)}`; a statement body would add nothing.
      "@typescript-eslint/no-confusing-void-expression": ["error", { ignoreArrowShorthand: true }],
    },
  },
  {
    rules: {
      "no-console": "error",
      "no-warning-comments": ["error", { terms: ["todo", "fixme", "xxx", "hack"] }],
      eqeqeq: ["error", "always"],
      "prefer-const": "error",
    },
  },
  {
    // The one app module allowed to write to the console: the logger adapter.
    files: ["src/lib/logger.ts"],
    rules: { "no-console": "off" },
  },
  {
    // Developer scripts run by hand in a terminal; printing is their output.
    files: ["scripts/**/*.mjs"],
    rules: { "no-console": "off" },
  },
  {
    // Test doubles are async to satisfy the interface they stand in for, even with nothing to await.
    files: ["tests/**/*.{ts,tsx}"],
    rules: { "@typescript-eslint/require-await": "off" },
  },
];

export default config;
