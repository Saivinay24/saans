/** The Gemini narrator: parsed output, a cache for identical prompts, null on any failure, and fact ids pinned to the plan. */
import { expect, it, vi } from "vitest";
import { buildPlan } from "@/lib/domain/plan";
import { narratePlan } from "@/lib/services/gemini";
import { DELHI, air, request } from "../helpers/fixtures";

const plan = buildPlan(request(), DELHI, air());

it("returns the parsed narrative from the generator", async () => {
  const generate = vi.fn().mockResolvedValue(
    JSON.stringify({
      headline: "h",
      overview: "o",
      items: [{ id: "mask", title: "Title", explanation: "Wear an N95." }],
    }),
  );
  const out = await narratePlan(plan, "en", generate);
  expect(out?.items[0]?.id).toBe("mask");
  expect(generate.mock.calls[0]?.[0]).toContain("Use ONLY numbers");
});

it("caches identical prompts", async () => {
  const generate = vi
    .fn()
    .mockResolvedValue(JSON.stringify({ headline: "h", overview: "o", items: [] }));
  const fresh = buildPlan(request({ language: "ta" }), DELHI, air());
  await narratePlan(fresh, "ta", generate);
  await narratePlan(fresh, "ta", generate);
  expect(generate).toHaveBeenCalledTimes(1);
});

it("returns null on invalid JSON, schema mismatch or errors", async () => {
  const quiet = vi.spyOn(console, "warn").mockImplementation(() => {});
  expect(await narratePlan(plan, "bn", vi.fn().mockResolvedValue("not json"))).toBeNull();
  expect(await narratePlan(plan, "mr", vi.fn().mockResolvedValue('{"headline":1}'))).toBeNull();
  expect(await narratePlan(plan, "te", vi.fn().mockRejectedValue(new Error("timeout")))).toBeNull();
  expect(await narratePlan(plan, "hi", vi.fn().mockRejectedValue("socket hang up"))).toBeNull();
  quiet.mockRestore();
});

it("restricts fact ids to the plan's own ids", async () => {
  const generate = vi
    .fn()
    .mockResolvedValue(JSON.stringify({ headline: "h", overview: "o", items: [] }));
  const plan = buildPlan(request({ language: "mr" }), DELHI, air({ pm25: 140 }));
  await narratePlan(plan, "mr", generate);
  expect(generate.mock.calls[0]?.[2]).toMatchObject({
    properties: {
      items: { items: { properties: { id: { enum: plan.facts.map((f) => f.id) } } } },
    },
  });
});
