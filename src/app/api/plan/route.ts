/** POST /api/plan: rate limited, size capped, zod validated; returns the verified plan or a user-safe error. */
import { NextResponse, type NextRequest } from "next/server";
import { getConfig } from "@/lib/config";
import { MAX_BODY_BYTES } from "@/lib/constants";
import { AppError, toErrorResponse } from "@/lib/http/errors";
import { RateLimiter } from "@/lib/http/rateLimit";
import { PlanRequestSchema, type PlanRequest } from "@/lib/schemas";
import { createPlan } from "@/lib/services/planService";
import { logger } from "@/lib/logger";

/** Node runtime: the Gemini SDK and the in-memory caches need it. */
export const runtime = "nodejs";
/** Never cached: every plan is built from live air data. */
export const dynamic = "force-dynamic";

const limiter = new RateLimiter(getConfig().RATE_LIMIT_PER_MINUTE);

/** First hop of x-forwarded-for (set by the platform), or a shared bucket when absent. */
function clientId(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anonymous";
}

/** The JSON body, refused with 413 when over the size cap (declared or actual) and 400 when not valid JSON. */
async function readBody(req: NextRequest): Promise<unknown> {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES)
    throw new AppError("PAYLOAD_TOO_LARGE", "Request is too large.", 413);
  const text = await req.text();
  if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES)
    throw new AppError("PAYLOAD_TOO_LARGE", "Request is too large.", 413);
  try {
    return JSON.parse(text);
  } catch {
    throw new AppError("BAD_REQUEST", "Request body must be valid JSON.", 400);
  }
}

/** The validated plan request, or a 400 naming the first invalid field. */
function parseRequest(body: unknown): PlanRequest {
  const parsed = PlanRequestSchema.safeParse(body);
  if (parsed.success) return parsed.data;
  const first = parsed.error.issues[0];
  throw new AppError(
    "BAD_REQUEST",
    first ? `Invalid ${first.path.join(".") || "request"}: ${first.message}` : "Invalid request.",
    400,
  );
}

/** POST /api/plan: validated profile in, verified personalised plan out. */
export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    if (!limiter.allow(clientId(req)))
      throw new AppError("RATE_LIMITED", "Too many requests. Please wait a minute.", 429);
    const plan = await createPlan(parseRequest(await readBody(req)));
    return NextResponse.json(plan, { headers: { "cache-control": "no-store" } });
  } catch (err) {
    const { status, body } = toErrorResponse(err);
    if (status >= 500 && !(err instanceof AppError))
      logger.error("plan failed", err instanceof Error ? err.message : "unknown");
    return NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });
  }
}
