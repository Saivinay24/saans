import { describe, expect, it, vi } from "vitest";
import { TtlCache } from "@/lib/cache";
import { AppError, toErrorResponse } from "@/lib/http/errors";
import { fetchJson } from "@/lib/http/fetchJson";
import { RateLimiter } from "@/lib/http/rateLimit";

describe("TtlCache", () => {
  it("expires entries after the TTL", () => {
    let now = 0;
    const cache = new TtlCache<string>(1000, 10, () => now);
    cache.set("a", "x");
    expect(cache.get("a")).toBe("x");
    now = 1000;
    expect(cache.get("a")).toBeUndefined();
  });

  it("evicts the least recently used entry when full", () => {
    const cache = new TtlCache<number>(60_000, 2);
    cache.set("a", 1);
    cache.set("b", 2);
    cache.get("a");
    cache.set("c", 3);
    expect(cache.get("b")).toBeUndefined();
    expect(cache.get("a")).toBe(1);
    expect(cache.size).toBe(2);
  });

  it("computes once and does not cache failures", async () => {
    const cache = new TtlCache<number>(60_000);
    const compute = vi.fn().mockRejectedValueOnce(new Error("boom")).mockResolvedValue(7);
    await expect(cache.getOrSet("k", compute)).rejects.toThrow("boom");
    expect(await cache.getOrSet("k", compute)).toBe(7);
    expect(await cache.getOrSet("k", compute)).toBe(7);
    expect(compute).toHaveBeenCalledTimes(2);
  });
});

describe("RateLimiter", () => {
  it("allows up to the limit per window, then resets", () => {
    let now = 0;
    const limiter = new RateLimiter(2, 60_000, () => now);
    expect([limiter.allow("ip"), limiter.allow("ip"), limiter.allow("ip")]).toEqual([true, true, false]);
    expect(limiter.allow("other")).toBe(true);
    now = 60_000;
    expect(limiter.allow("ip")).toBe(true);
  });
});

describe("errors", () => {
  it("exposes AppError messages but hides unexpected errors", () => {
    expect(toErrorResponse(new AppError("NOT_FOUND", "No city", 404))).toEqual({ status: 404, body: { error: { code: "NOT_FOUND", message: "No city" } } });
    const hidden = toErrorResponse(new Error("db password leaked in stack"));
    expect(hidden.status).toBe(500);
    expect(JSON.stringify(hidden.body)).not.toContain("password");
  });
});

describe("fetchJson", () => {
  it("returns parsed JSON on success", async () => {
    const fake = vi.fn().mockResolvedValue(new Response('{"ok":true}', { status: 200 }));
    expect(await fetchJson("https://x.test", 1000, fake)).toEqual({ ok: true });
  });

  it("maps network failures and HTTP errors to a 502 AppError", async () => {
    await expect(fetchJson("https://x.test", 1000, vi.fn().mockRejectedValue(new Error("ECONNRESET")))).rejects.toMatchObject({ status: 502 });
    await expect(fetchJson("https://x.test", 1000, vi.fn().mockResolvedValue(new Response("", { status: 500 })))).rejects.toMatchObject({ status: 502 });
  });
});

describe("content security policy", async () => {
  const { buildPageCsp, createNonce, API_CSP } = await import("@/lib/http/csp");

  it("allows scripts only with the request nonce in production", () => {
    const csp = buildPageCsp("abc123", false);
    expect(csp).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(csp).not.toMatch(/script-src[^;]*unsafe-(inline|eval)/);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
  });

  it("allows styles only from our own files in production: no inline styles", () => {
    const csp = buildPageCsp("abc123", false);
    expect(csp).toContain("style-src 'self';");
    expect(csp).not.toContain("unsafe-inline");
  });

  it("adds unsafe-eval only in development", () => {
    expect(buildPageCsp("n", true)).toContain("'unsafe-eval'");
  });

  it("creates unique 128-bit nonces", () => {
    const a = createNonce();
    expect(a).toMatch(/^[A-Za-z0-9+/]{22}==$/);
    expect(createNonce()).not.toBe(a);
  });

  it("locks API responses down completely", () => {
    expect(API_CSP).toBe("default-src 'none'; frame-ancestors 'none'");
  });
});
