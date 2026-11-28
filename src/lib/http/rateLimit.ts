/**
 * Fixed-window rate limiter keyed by client id (IP). In-memory, per instance:
 * it blunts abuse of the Gemini quota; a shared store (e.g. Redis) would be the multi-instance upgrade.
 */
export class RateLimiter {
  private readonly hits = new Map<string, { count: number; windowStart: number }>();

  constructor(
    private readonly limit: number,
    private readonly windowMs = 60_000,
    private readonly now: () => number = Date.now,
  ) {}

  /** True if the request is allowed, and records it. */
  allow(clientId: string): boolean {
    const t = this.now();
    const entry = this.hits.get(clientId);
    if (!entry || t - entry.windowStart >= this.windowMs) {
      this.hits.set(clientId, { count: 1, windowStart: t });
      this.sweep(t);
      return true;
    }
    if (entry.count >= this.limit) return false;
    entry.count += 1;
    return true;
  }

  private sweep(t: number): void {
    for (const [key, entry] of this.hits)
      if (t - entry.windowStart >= this.windowMs) this.hits.delete(key);
  }
}
