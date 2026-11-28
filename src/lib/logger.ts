/** The one module that writes to the console: server logs, prefixed so they are easy to find in the platform's log view. */

/** Details are optional; when present they follow the message as a second argument, never inside it. */
const withDetail = (message: string, detail: unknown): unknown[] =>
  detail === undefined ? [`[saans] ${message}`] : [`[saans] ${message}`, detail];

/** Server-side log lines. Never pass user input or secrets as the message. */
export const logger = {
  /** Something degraded but the request still succeeded (a fallback was used). */
  warn: (message: string, detail?: unknown): void => {
    console.warn(...withDetail(message, detail));
  },
  /** The request failed for a reason the user cannot fix. */
  error: (message: string, detail?: unknown): void => {
    console.error(...withDetail(message, detail));
  },
};
