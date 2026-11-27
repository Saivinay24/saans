import "server-only";
import { z } from "zod";

const EnvSchema = z.object({
  GEMINI_API_KEY: z.string().min(1).optional(),
  GEMINI_MODEL: z.string().min(1).default("gemini-3.5-flash"),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().positive().default(12000),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(12),
});

export type AppConfig = z.infer<typeof EnvSchema>;

let cached: AppConfig | undefined;

/** Validated server configuration. A missing Gemini key is allowed: the app then serves the verified rule-based plan. */
export function getConfig(): AppConfig {
  cached ??= EnvSchema.parse(process.env);
  return cached;
}
