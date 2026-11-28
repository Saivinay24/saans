/** Script policing: each plan language may only use its own Indian script (or Latin). */
import type { LanguageCode } from "@/lib/schemas";

/** Unicode block of each plan language's script; English has none (Latin only). Hindi and Marathi share Devanagari. */
export const SCRIPT_BLOCKS: Record<LanguageCode, readonly [number, number] | null> = {
  en: null,
  hi: [0x0900, 0x097f],
  mr: [0x0900, 0x097f],
  bn: [0x0980, 0x09ff],
  ta: [0x0b80, 0x0bff],
  te: [0x0c00, 0x0c7f],
};

/** Danda and double danda: encoded in the Devanagari block but the shared full stop of Bengali and others. */
const SHARED_PUNCTUATION = new Set([0x0964, 0x0965]);

/** The Indic range we police: Devanagari through Malayalam. */
const INDIC_START = 0x0900;
const INDIC_END = 0x0d7f;

/** A code point in the policed Indic range that is not shared punctuation. */
const isPoliced = (cp: number): boolean =>
  cp >= INDIC_START && cp <= INDIC_END && !SHARED_PUNCTUATION.has(cp);

/** True when the code point lies inside the given script block (never for a language with none). */
const inBlock = (cp: number, block: readonly [number, number] | null): boolean =>
  block !== null && cp >= block[0] && cp <= block[1];

/**
 * True if the text uses an Indian script other than the plan language's own, e.g. a Hindi word
 * in Devanagari inside a Telugu sentence. Such lines are rejected and fall back to the verified rule text.
 */
export function hasForeignScript(text: string, language: LanguageCode): boolean {
  const own = SCRIPT_BLOCKS[language];
  for (const ch of text) {
    const cp = Number(ch.codePointAt(0));
    if (isPoliced(cp) && !inBlock(cp, own)) return true;
  }
  return false;
}
