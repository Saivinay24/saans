/** CPCB National AQI: sub-index interpolation at band edges, the worse pollutant wins, and the category for each value. */
import { describe, expect, it } from "vitest";
import { PM10_BREAKPOINTS, PM25_BREAKPOINTS } from "@/lib/constants";
import { categoryFor, nationalAqi, subIndex } from "@/lib/domain/aqi";

describe("subIndex (CPCB interpolation)", () => {
  it.each([
    [0, 0],
    [30, 50],
    [60, 100],
    [90, 200],
    [120, 300],
    [250, 400],
    [380, 500],
  ])("PM2.5 %d µg/m³ maps to index %d at band edges", (conc, index) => {
    expect(subIndex(conc, PM25_BREAKPOINTS)).toBe(index);
  });

  it("interpolates inside a band", () => {
    expect(subIndex(185, PM25_BREAKPOINTS)).toBe(350);
    expect(subIndex(175, PM10_BREAKPOINTS)).toBe(150);
  });

  it("caps at 500 and treats bad input as clean", () => {
    expect(subIndex(999, PM25_BREAKPOINTS)).toBe(500);
    expect(subIndex(-5, PM25_BREAKPOINTS)).toBe(0);
    expect(subIndex(Number.NaN, PM25_BREAKPOINTS)).toBe(0);
  });
});

describe("nationalAqi", () => {
  it("takes the higher sub-index and names the dominant pollutant", () => {
    expect(nationalAqi(186, 200)).toMatchObject({ value: 351, dominant: "pm25" });
    expect(nationalAqi(20, 300)).toMatchObject({ value: 250, dominant: "pm10" });
  });

  it("assigns CPCB categories", () => {
    expect(categoryFor(40).label).toBe("Good");
    expect(categoryFor(100).label).toBe("Satisfactory");
    expect(categoryFor(150).label).toBe("Moderate");
    expect(categoryFor(250).label).toBe("Poor");
    expect(categoryFor(351).label).toBe("Very Poor");
    expect(categoryFor(480).label).toBe("Severe");
    expect(categoryFor(9999).label).toBe("Severe");
  });
});
