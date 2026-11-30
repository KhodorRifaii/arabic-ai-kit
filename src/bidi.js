import { RTL_NON_LETTERS } from './rtl-chars.js';

const RTL_LETTERS = /[֐-ࣿיִ-﷿ﹰ-﻿]/u;

/**
 * Direction of the first strong character: 'rtl', 'ltr', or 'none' when there is none.
 * Letters in the Arabic/Hebrew ranges and strong RTL symbols are rtl, any other letter is ltr.
 * Digits (including Arabic-Indic) and punctuation are neutral.
 */
export function firstStrong(text) {
  // Unicode bidi rule P2: characters inside an isolate (LRI, RLI, FSI ... PDI) do not decide the
  // direction of the surrounding text. Embedding controls (LRE, RLE, LRO, RLO, PDF) are not strong
  // characters themselves and are skipped.
  let isolateDepth = 0;
  for (const ch of text) {
    if (ch === '\u2066' || ch === '\u2067' || ch === '\u2068') { isolateDepth++; continue; }
    if (ch === '\u2069') { if (isolateDepth > 0) isolateDepth--; continue; }
    if (isolateDepth > 0) continue;
    if ('\u202A\u202B\u202C\u202D\u202E'.includes(ch)) continue;
    // Explicit bidi marks: LRM is strong ltr; RLM and ALM are strong rtl.
    if (ch === '‎') return 'ltr';
    if (ch === '‏' || ch === '؜') return 'rtl';
    if (RTL_NON_LETTERS.test(ch)) return 'rtl';
    if (!/\p{L}/u.test(ch)) continue;
    return RTL_LETTERS.test(ch) ? 'rtl' : 'ltr';
  }
  return 'none';
}
