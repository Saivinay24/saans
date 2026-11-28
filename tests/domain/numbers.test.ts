/** Number grounding: digits inside names (PM2.5, N95, CO2) are not claims, Indic digits are read, and invented figures are caught. */
import { describe, expect, it } from "vitest";
import { extractNumbers, ungroundedNumbers } from "@/lib/domain/numbers";

describe("extractNumbers", () => {
  it("ignores digits that belong to names like PM2.5, N95 and CO2", () => {
    expect(extractNumbers("PM2.5 and PM 10 with an N95 cut CO2 and NO2 by 80%")).toEqual([80]);
  });

  it("normalises Indic digits and thousands separators", () => {
    expect(extractNumbers("AQI ३५१ है")).toEqual([351]);
    expect(extractNumbers("১৮৬ µg")).toEqual([186]);
    expect(extractNumbers("about 1,040 kg")).toEqual([1040]);
  });
});

describe("ungroundedNumbers", () => {
  it("reads the stacked mathematical digit sets, where one run of ten follows another", () => {
    // Bold, double-struck, sans-serif, sans-serif bold and monospace digits sit back to back.
    expect(extractNumbers("𝟏𝟖𝟔 𝟙𝟠𝟞 𝟣𝟪𝟨 𝟭𝟴𝟲 𝟷𝟾𝟼")).toEqual([186, 186, 186, 186, 186]);
  });

  it("accepts figures within rounding tolerance and rejects invented ones", () => {
    expect(ungroundedNumbers("about 94 µg/m³ at 3 PM", [94, 3])).toEqual([]);
    expect(ungroundedNumbers("cuts exposure by 90%", [94, 3])).toEqual([90]);
  });
});

describe("named tokens in Indian scripts", () => {
  it.each([
    ["Hindi", "पीएम 2.5 का स्तर 94 है, एन95 मास्क पहनें, सीओ2 कम होगा", [94]],
    ["Hindi with Devanagari digits", "पीएम२.५ ९४ है", [94]],
    ["Bengali", "পিএম ২.৫ এখন ৯৪", [94]],
    ["Tamil", "பிஎம் 2.5 அளவு 94, என்95 முகக்கவசம்", [94]],
    ["Telugu", "పీఎం 2.5 స్థాయి 94", [94]],
    ["Latin with a hyphen", "PM-2.5 is 94 with an N-95", [94]],
  ])("%s: only the real figures remain", (_lang, text, expected) => {
    expect(extractNumbers(text)).toEqual(expected);
  });

  it("still catches a number that merely follows a word", () => {
    expect(extractNumbers("open for 10 minutes, about 95 percent")).toEqual([10, 95]);
  });
});
