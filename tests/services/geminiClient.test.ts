/**
 * The Gemini client with the SDK mocked: the request it sends (model, JSON schema, deadline, thinking budget),
 * the reply it returns, and which generator the narrator picks from the environment.
 */
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { buildPlan } from "@/lib/domain/plan";
import { DELHI, air, request } from "../helpers/fixtures";

/** The one SDK call the client makes, typed as the client uses it. */
type Request = { model: string; contents: string; config: Record<string, unknown> };
const generateContent = vi.fn<(request: Request) => Promise<{ text?: string }>>();
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    readonly models = { generateContent };
  },
}));

const REPLY = { headline: "h", overview: "o", items: [] };

beforeEach(() => {
  vi.resetModules();
  generateContent.mockReset();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

it("sends structured JSON requests with a deadline, and the thinking budget only when set", async () => {
  const { geminiGenerator } = await import("@/lib/services/geminiClient");
  generateContent.mockResolvedValue({ text: "{}" });
  const base = { apiKey: "test-key", model: "m", timeoutMs: 1000 };
  expect(await geminiGenerator(base)("sys", "prompt", { type: "object" })).toBe("{}");
  expect(await geminiGenerator({ ...base, thinkingBudget: 0 })("sys", "p", {})).toBe("{}");
  const [plain, budgeted] = generateContent.mock.calls.map(([args]) => args);
  expect(plain).toMatchObject({ model: "m", contents: "prompt" });
  expect(plain?.config).toMatchObject({
    responseMimeType: "application/json",
    systemInstruction: "sys",
  });
  expect(plain?.config).not.toHaveProperty("thinkingConfig");
  expect(budgeted?.config).toMatchObject({ thinkingConfig: { thinkingBudget: 0 } });
});

it("returns an empty string when the model sends no text", async () => {
  const { geminiGenerator } = await import("@/lib/services/geminiClient");
  generateContent.mockResolvedValue({});
  expect(await geminiGenerator({ apiKey: "k", model: "m", timeoutMs: 1 })("s", "p", {})).toBe("");
});

it("uses the Gemini API when a key is configured, and no model at all without one", async () => {
  const plan = buildPlan(request(), DELHI, air());
  vi.stubEnv("GEMINI_API_KEY", undefined);
  const unkeyed = await import("@/lib/services/gemini");
  expect(await unkeyed.narratePlan(plan, "en")).toBeNull();
  expect(generateContent).not.toHaveBeenCalled();

  vi.resetModules();
  vi.stubEnv("GEMINI_API_KEY", "test-key");
  generateContent.mockResolvedValue({ text: JSON.stringify(REPLY) });
  const keyed = await import("@/lib/services/gemini");
  expect(await keyed.narratePlan(plan, "en")).toEqual(REPLY);
  expect(generateContent).toHaveBeenCalledTimes(1);
});
