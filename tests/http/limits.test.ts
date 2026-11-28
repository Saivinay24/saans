/** The TTL cache and the per-client rate limiter: entries expire, the oldest is evicted, and a client is held to its budget. */
import { describe, expect, it, vi } from "vitest";
import { TtlCache } from "@/lib/cache";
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
    expect([limiter.allow("ip"), limiter.allow("ip"), limiter.allow("ip")]).toEqual([
      true,
      true,
      false,
    ]);
    expect(limiter.allow("other")).toBe(true);
    now = 60_000;
    expect(limiter.allow("ip")).toBe(true);
  });
});
