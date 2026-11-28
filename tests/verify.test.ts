import { describe, expect, it } from "vitest";
import type { Fact } from "@/lib/domain/recommendations";
import { extractNumbers, hasForeignScript, ungroundedNumbers, verifyNarrative } from "@/lib/domain/verify";

const facts: Fact[] = [
  { id: "health-advisory", category: "health", title: "Air is Very Poor (AQI 351)", detail: "PM2.5 is 186 µg/m³.", numbers: [351, 186] },
  { id: "ventilate", category: "indoor", title: "Air out at 3 PM", detail: "Open windows at 3 PM (94 µg/m³).", numbers: [94, 15, 3] },
];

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
  it("accepts figures within rounding tolerance and rejects invented ones", () => {
    expect(ungroundedNumbers("about 94 µg/m³ at 3 PM", [94, 3])).toEqual([]);
    expect(ungroundedNumbers("cuts exposure by 90%", [94, 3])).toEqual([90]);
  });
});

describe("verifyNarrative", () => {
  it("keeps grounded AI text", () => {
    const v = verifyNarrative(
      {
        headline: "Very Poor air, AQI 351",
        overview: "Stay in.",
        items: [{ id: "ventilate", title: "Title", explanation: "Open up at 15:00 when it is 94 µg/m³." }],
      },
      facts,
    );
    expect(v.headline).toBe("Very Poor air, AQI 351");
    expect(v.facts.find((f) => f.id === "ventilate")).toMatchObject({ source: "ai" });
    expect(v.facts.find((f) => f.id === "health-advisory")).toMatchObject({ source: "rules", explanation: "PM2.5 is 186 µg/m³." });
  });

  it("falls back to rule text when the AI invents a number", () => {
    const v = verifyNarrative(
      { headline: "Air at 999", overview: "ok", items: [{ id: "ventilate", title: "Title", explanation: "Open windows; it drops 70%." }] },
      facts,
    );
    expect(v.headline).toBeNull();
    expect(v.facts.find((f) => f.id === "ventilate")).toMatchObject({ source: "rules" });
    expect(v.rejections.map((r) => r.target)).toEqual(["ventilate", "headline"]);
  });

  it("drops unknown ids and keeps the first of duplicates", () => {
    const v = verifyNarrative(
      {
        headline: "h",
        overview: "o",
        items: [
          { id: "made-up", title: "Title", explanation: "x" },
          { id: "ventilate", title: "Title", explanation: "first" },
          { id: "ventilate", title: "Title", explanation: "second" },
        ],
      },
      facts,
    );
    expect(v.facts.find((f) => f.id === "ventilate")?.explanation).toBe("first");
    expect(v.rejections).toEqual([{ target: "made-up", reason: "unknown fact id" }]);
  });

  it("serves the full rule-based plan when there is no narrative", () => {
    const v = verifyNarrative(null, facts);
    expect(v.facts.every((f) => f.source === "rules")).toBe(true);
    expect(v.headline).toBeNull();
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

describe("translated titles and impacts", () => {
  const withImpact: Fact[] = [
    { id: "mask", category: "health", title: "N95 for every trip outside", detail: "Wear an N95.", impact: "About 80% less PM2.5 inhaled", numbers: [80] },
  ];

  it("uses the verified translated title and impact", () => {
    const v = verifyNarrative(
      { headline: "h", overview: "o", items: [{ id: "mask", title: "बाहर N95 पहनें", explanation: "एन95 पहनें।", impact: "लगभग 80% कम पीएम 2.5" }] },
      withImpact,
    );
    expect(v.facts[0]).toMatchObject({ source: "ai", title: "बाहर N95 पहनें", impact: "लगभग 80% कम पीएम 2.5" });
  });

  it("rejects the whole line when an invented number hides in the title or impact", () => {
    const v = verifyNarrative(
      { headline: "h", overview: "o", items: [{ id: "mask", title: "N95", explanation: "Wear it.", impact: "99% safer" }] },
      withImpact,
    );
    expect(v.facts[0]).toMatchObject({ source: "rules", title: "N95 for every trip outside", impact: "About 80% less PM2.5 inhaled" });
  });

  it("never adds an impact line the rule did not define", () => {
    const v = verifyNarrative(
      { headline: "h", overview: "o", items: [{ id: "ventilate", title: "Air out", explanation: "Open at 3 PM.", impact: "Much healthier" }] },
      facts,
    );
    expect(v.facts.find((f) => f.id === "ventilate")?.impact).toBeUndefined();
  });
});

describe("script check", () => {
  it("flags another Indian script inside the plan language, allows its own", () => {
    expect(hasForeignScript("ఈ రోజు ఢిల్లీలో గాలి చాలా खराबంగా ఉంది", "te")).toBe(true);
    expect(hasForeignScript("ఈ రోజు ఢిల్లీలో గాలి చాలా చెడుగా ఉంది, PM2.5 141", "te")).toBe(false);
    expect(hasForeignScript("आज हवा बहुत खराब है", "mr")).toBe(false);
    expect(hasForeignScript("আজ বাতাস খুব খারাপ", "ta")).toBe(true);
    expect(hasForeignScript("Air is बहुत poor", "en")).toBe(true);
    // The danda is shared punctuation (Bengali full stop), not a foreign script.
    expect(hasForeignScript("আজ বাতাস খুব খারাপ। জানালা বন্ধ রাখুন।", "bn")).toBe(false);
  });

  it("rejects a mixed-script line and headline so the verified rule text is shown instead", () => {
    const v = verifyNarrative(
      { headline: "గాలి చాలా खराबంగా ఉంది", overview: "జాగ్రత్తగా ఉండండి", items: [{ id: "ventilate", title: "కిటికీలు खोलें", explanation: "3 PM కి తెరవండి" }] },
      facts,
      "te",
    );
    expect(v.headline).toBeNull();
    expect(v.overview).toBe("జాగ్రత్తగా ఉండండి");
    expect(v.facts.find((f) => f.id === "ventilate")?.source).toBe("rules");
    expect(v.rejections.map((r) => r.reason)).toContain("mixed script for te");
  });
});
