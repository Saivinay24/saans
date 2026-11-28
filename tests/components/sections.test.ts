/** The headline shown as a title: a closing full stop or danda is dropped, other punctuation kept. */
import { describe, expect, it } from "vitest";

describe("headline as a title", async () => {
  const { asTitle } = await import("@/components/plan/sections");
  it("drops a closing full stop or danda, keeps other punctuation", () => {
    expect(asTitle("Stay safe inside today.")).toBe("Stay safe inside today");
    expect(asTitle("आज घर के अंदर रहें।")).toBe("आज घर के अंदर रहें");
    expect(asTitle("Is the air safe?")).toBe("Is the air safe?");
  });
});
