import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // Next enforces server-only at build time; tests import server modules directly.
      "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)),
    },
  },
  test: {
    globals: true,
    environment: "node",
    include: ["tests/**/*.test.{ts,tsx}"],
    coverage: {
      // Every logic module: the lib layer plus the non-JSX modules under components (hooks, geometry, client).
      // Rendered components are covered by the axe tests and the pixel comparison instead.
      include: ["src/lib/**", "src/components/**/*.ts"],
      // Every statement, branch, function and line: any gap fails the run.
      thresholds: { statements: 100, branches: 100, functions: 100, lines: 100 },
    },
  },
});
