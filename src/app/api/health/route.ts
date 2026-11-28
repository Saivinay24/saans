/** GET /api/health: liveness for uptime checks. No data, no secrets. */
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Liveness probe for the platform and uptime checks. */
export function GET(): NextResponse {
  return NextResponse.json({ status: "ok" }, { headers: { "cache-control": "no-store" } });
}
