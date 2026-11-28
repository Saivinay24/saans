/** The form's mapping to an API request: device coordinates win over the city, and no commute means zero distance. */
import { describe, expect, it } from "vitest";
import { INITIAL_FORM, toRequest } from "@/components/formState";

describe("form mapping", () => {
  it("prefers browser coordinates and zeroes the commute when there is none", () => {
    const req = toRequest({
      ...INITIAL_FORM,
      coords: { lat: 28.61, lon: 77.21 },
      commuteMode: "none",
    });
    expect(req.location).toEqual({ lat: 28.61, lon: 77.21 });
    expect(req.lifestyle.commuteKmPerDay).toBe(0);
  });
});
