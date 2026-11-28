/** An error that is safe to show the user. Anything else is reported as a generic 500. */
export class AppError extends Error {
  constructor(
    readonly code: "BAD_REQUEST" | "NOT_FOUND" | "RATE_LIMITED" | "PAYLOAD_TOO_LARGE" | "UPSTREAM",
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "AppError";
  }
}

/** The only error shape clients ever see: a stable code and a user-safe message. */
export interface ErrorBody {
  readonly error: { readonly code: string; readonly message: string };
}

/** Map any thrown value to a status and a body with no internals. */
export function toErrorResponse(err: unknown): { status: number; body: ErrorBody } {
  if (err instanceof AppError)
    return { status: err.status, body: { error: { code: err.code, message: err.message } } };
  return {
    status: 500,
    body: { error: { code: "INTERNAL", message: "Something went wrong. Please try again." } },
  };
}
