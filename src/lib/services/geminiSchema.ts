/** The JSON Schema handed to Gemini's structured output; it mirrors NarrativeSchema, which re-checks the reply. */

/** One explained fact. The id is an enum of the plan's own fact ids, so decoding cannot invent one. */
function itemJsonSchema(factIds: readonly string[]) {
  return {
    type: "object",
    properties: {
      id: {
        type: "string",
        enum: [...factIds],
        description: "The id of the fact being explained.",
      },
      title: {
        type: "string",
        description: "The fact's title in the requested language, max 8 words.",
      },
      explanation: {
        type: "string",
        description:
          "One or two short sentences (max 35 words): what to do and its direct impact, using only numbers present in that fact.",
      },
      impact: {
        type: "string",
        description:
          "The fact's impact line in the requested language, max 12 words; empty string if the fact has none.",
      },
    },
    required: ["id", "title", "explanation", "impact"],
  } as const;
}

/**
 * JSON Schema handed to Gemini's structured output (mirrors NarrativeSchema).
 * Fact ids are an enum, so constrained decoding cannot produce an id that does not exist.
 */
export function narrativeJsonSchema(factIds: readonly string[]) {
  return {
    type: "object",
    properties: {
      headline: {
        type: "string",
        description: "One short, calm line for the family, max 12 words.",
      },
      overview: {
        type: "string",
        description:
          "2 sentences: who at home is most at risk today and the single most important move.",
      },
      items: {
        type: "array",
        items: itemJsonSchema(factIds),
      },
    },
    required: ["headline", "overview", "items"],
  } as const;
}
