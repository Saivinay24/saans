/** Server configuration from the environment, validated once. Server-only: keys never reach the browser. */
import "server-only";
import { z } from "zod";

const EnvSchema = z.object({
  GEMINI_API_KEY: z.string().min(1).optional(),
  /** Flash-Lite: ~2 s for a full 11-item plan in Hindi vs ~5.7 s for Flash (measured 2026-11-28, see README). */
  GEMINI_MODEL: z.string().min(1).default("gemini-3.5-flash-lite"),
  /** Hard cap; past this the verified rule text is served instead. */
  GEMINI_TIMEOUT_MS: z.coerce.number().int().positive().default(8000),
  /** Only for thinking models (e.g. gemini-3.5-flash). Flash-Lite rejects the parameter, so it is unset by default. */
  GEMINI_THINKING_BUDGET: z.coerce.number().int().min(0).optional(),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(12),
});

/** The validated environment: Gemini key, model, deadline and thinking budget, and the rate limit. */
export type AppConfig = z.infer<typeof EnvSchema>;

let cached: AppConfig | undefined;

/** Validated server configuration. A missing Gemini key is allowed: the app then serves the verified rule-based plan. */
export function getConfig(): AppConfig {
  cached ??= EnvSchema.parse(process.env);
  return cached;
}
