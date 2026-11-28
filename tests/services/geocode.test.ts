/** Geocoding: the Indian match is preferred, and no match is a 404 the user can act on. */
import { describe, expect, it } from "vitest";
import { pickPlace } from "@/lib/services/geocode";

describe("geocoding", () => {
  it("prefers the Indian match", () => {
    const place = pickPlace({
      results: [
        { name: "Delhi", latitude: 42.2, longitude: -74.9, country_code: "US" },
        { name: "Delhi", latitude: 28.65, longitude: 77.23, country_code: "IN", admin1: "Delhi" },
      ],
    });
    expect(place).toEqual({ name: "Delhi", region: "Delhi", lat: 28.65, lon: 77.23 });
  });

  it("returns a 404 AppError when nothing matches", () => {
    expect(() => pickPlace({})).toThrow(expect.objectContaining({ status: 404 }));
    expect(() => pickPlace({ results: "malformed" })).toThrow(
      expect.objectContaining({ status: 404 }),
    );
  });
});
