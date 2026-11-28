/** User-safe errors, fetch with timeouts, and the content security policy each response carries. */
import { describe, expect, it, vi } from "vitest";
import { AppError, toErrorResponse } from "@/lib/http/errors";
import { fetchJson } from "@/lib/http/fetchJson";

describe("errors", () => {
  it("exposes AppError messages but hides unexpected errors", () => {
    expect(toErrorResponse(new AppError("NOT_FOUND", "No city", 404))).toEqual({
      status: 404,
      body: { error: { code: "NOT_FOUND", message: "No city" } },
    });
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
    await expect(
      fetchJson("https://x.test", 1000, vi.fn().mockRejectedValue(new Error("ECONNRESET"))),
    ).rejects.toMatchObject({ status: 502 });
    await expect(
      fetchJson(
        "https://x.test",
        1000,
        vi.fn().mockResolvedValue(new Response("", { status: 500 })),
      ),
    ).rejects.toMatchObject({ status: 502 });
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
