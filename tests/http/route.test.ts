/** POST /api/plan: 200 with an uncached plan, 400 for bad JSON or schema, 413 when too large, 429 when flooded, 500 hiding internals. */
import { NextRequest } from "next/server";
import { z } from "zod";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { request } from "../helpers/fixtures";

vi.mock("@/lib/services/planService", () => ({
  createPlan: vi.fn(async () => ({ headline: "ok" })),
}));

const { POST } = await import("@/app/api/plan/route");
const { createPlan } = await import("@/lib/services/planService");

/** The error shape every non-200 response carries. */
const ErrorBody = z.object({ error: z.object({ message: z.string() }) });

let ip = 0;
function post(body: string, headers: Record<string, string> = {}) {
  ip += 1;
  return POST(
    new NextRequest("http://localhost/api/plan", {
      method: "POST",
      body,
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": `10.0.0.${ip}`,
        ...headers,
      },
    }),
  );
}

beforeEach(() => vi.mocked(createPlan).mockClear());

describe("POST /api/plan", () => {
  it("returns the plan for a valid request, uncached", async () => {
    const res = await post(JSON.stringify(request()));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ headline: "ok" });
  });

  it("rejects invalid JSON and schema violations with 400 and a clear message", async () => {
    expect((await post("{oops")).status).toBe(400);
    const res = await post(JSON.stringify({ ...request(), language: "fr" }));
    expect(res.status).toBe(400);
    expect(ErrorBody.parse(await res.json()).error.message).toContain("language");
    expect(createPlan).not.toHaveBeenCalled();
  });

  it("rejects unknown fields and script-like city names", async () => {
    expect((await post(JSON.stringify({ ...request(), admin: true }))).status).toBe(400);
    expect(
      (await post(JSON.stringify(request({ location: { city: "<script>alert(1)</script>" } }))))
        .status,
    ).toBe(400);
  });
});

describe("POST /api/plan limits", () => {
  it("rejects oversized bodies with 413", async () => {
    const res = await post(JSON.stringify({ ...request(), pad: "x".repeat(5000) }));
    expect(res.status).toBe(413);
  });

  it("rate limits a single client", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 14; i++) {
      const res = await POST(
        new NextRequest("http://localhost/api/plan", {
          method: "POST",
          body: JSON.stringify(request()),
          headers: { "x-forwarded-for": "203.0.113.9" },
        }),
      );
      statuses.push(res.status);
    }
    expect(statuses.filter((s) => s === 429).length).toBeGreaterThan(0);
  });

  it("hides internal errors behind a generic 500", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(createPlan).mockRejectedValueOnce(new Error("secret internals"));
    const res = await post(JSON.stringify(request()));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("secret");
    quiet.mockRestore();
  });
});
