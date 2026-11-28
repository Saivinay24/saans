/**
 * Content-Security-Policy for HTML pages. Scripts run only with this request's nonce
 * ('strict-dynamic' lets Next's own nonce'd loader pull its chunks); no inline or third-party script.
 * Styles load only from our own files: band colours come from data attributes and the chart readout is
 * positioned through CSSOM, so no inline style is ever needed. Dev keeps 'unsafe-inline' for Next's overlay.
 */
export function buildPageCsp(nonce: string, isDev: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self'${isDev ? " 'unsafe-inline'" : ""}`,
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

/** JSON endpoints never render content, so they get the strictest possible policy. */
export const API_CSP = "default-src 'none'; frame-ancestors 'none'";

/** 128 bits of randomness, base64. Unique per request. */
export function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}
