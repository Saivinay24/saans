/** Per-request CSP nonce for pages; Next attaches it to its own scripts. */
import { NextResponse, type NextRequest } from "next/server";
import { buildPageCsp, createNonce } from "@/lib/http/csp";

/** Issues a fresh CSP nonce for every page request; Next applies it to its own scripts. */
export function proxy(request: NextRequest): NextResponse {
  const nonce = createNonce();
  const csp = buildPageCsp(nonce, process.env.NODE_ENV === "development");
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

/** Pages only: API routes, static assets and prefetches do not need a page nonce. */
export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
