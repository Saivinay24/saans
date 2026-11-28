/** Outbound JSON with a hard timeout; upstream failures become safe, user-facing errors. */
import { UPSTREAM_TIMEOUT_MS } from "@/lib/constants";
import { AppError } from "@/lib/http/errors";

/** GET JSON with a hard timeout. Upstream failures become a user-safe AppError. */
export async function fetchJson(
  url: string,
  timeoutMs = UPSTREAM_TIMEOUT_MS,
  fetchImpl: typeof fetch = fetch,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetchImpl(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { accept: "application/json" },
    });
  } catch {
    throw new AppError(
      "UPSTREAM",
      "The air-quality service is not responding. Please try again shortly.",
      502,
    );
  }
  if (!response.ok)
    throw new AppError(
      "UPSTREAM",
      "The air-quality service returned an error. Please try again shortly.",
      502,
    );
  return response.json();
}
