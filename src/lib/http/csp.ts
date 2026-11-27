/**
 * Content-Security-Policy for HTML pages. Scripts run only with this request's nonce
 * ('strict-dynamic' lets Next's own nonce'd loader pull its chunks); no inline or third-party script.
 * Styles allow inline attributes because React writes the AQI colour as a CSS variable on one element.
 */
export function buildPageCsp(nonce: string, isDev: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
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
