/** Script policing: another Indian script inside the plan language is flagged; its own script, Latin and the shared danda are not. */
import { describe, expect, it } from "vitest";
import { hasForeignScript } from "@/lib/domain/script";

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
});
