/** The verifier per line: translated titles and impacts are checked like explanations, and mixed-script lines are rejected. */
import { expect, it } from "vitest";
import type { Fact } from "@/lib/domain/recommendations";
import { verifyNarrative } from "@/lib/domain/verify";
import { facts } from "../helpers/facts";

const withImpact: Fact[] = [
  {
    id: "mask",
    category: "health",
    title: "N95 for every trip outside",
    detail: "Wear an N95.",
    impact: "About 80% less PM2.5 inhaled",
    numbers: [80],
  },
];

it("uses the verified translated title and impact", () => {
  const v = verifyNarrative(
    {
      headline: "h",
      overview: "o",
      items: [
        {
          id: "mask",
          title: "बाहर N95 पहनें",
          explanation: "एन95 पहनें।",
          impact: "लगभग 80% कम पीएम 2.5",
        },
      ],
    },
    withImpact,
  );
  expect(v.facts[0]).toMatchObject({
    source: "ai",
    title: "बाहर N95 पहनें",
    impact: "लगभग 80% कम पीएम 2.5",
  });
});

it("rejects the whole line when an invented number hides in the title or impact", () => {
  const v = verifyNarrative(
    {
      headline: "h",
      overview: "o",
      items: [{ id: "mask", title: "N95", explanation: "Wear it.", impact: "99% safer" }],
    },
    withImpact,
  );
  expect(v.facts[0]).toMatchObject({
    source: "rules",
    title: "N95 for every trip outside",
    impact: "About 80% less PM2.5 inhaled",
  });
});

it("never adds an impact line the rule did not define", () => {
  const v = verifyNarrative(
    {
      headline: "h",
      overview: "o",
      items: [
        {
          id: "ventilate",
          title: "Air out",
          explanation: "Open at 3 PM.",
          impact: "Much healthier",
        },
      ],
    },
    facts,
  );
  expect(v.facts.find((f) => f.id === "ventilate")?.impact).toBeUndefined();
});

it("rejects a mixed-script line and headline so the verified rule text is shown instead", () => {
  const v = verifyNarrative(
    {
      headline: "గాలి చాలా खराबంగా ఉంది",
      overview: "జాగ్రత్తగా ఉండండి",
      items: [{ id: "ventilate", title: "కిటికీలు खोलें", explanation: "3 PM కి తెరవండి" }],
    },
    facts,
    "te",
  );
  expect(v.headline).toBeNull();
  expect(v.overview).toBe("జాగ్రత్తగా ఉండండి");
  expect(v.facts.find((f) => f.id === "ventilate")?.source).toBe("rules");
  expect(v.rejections.map((r) => r.reason)).toContain("mixed script for te");
});
