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

/**
 * Direction by majority of letters: 'rtl' if most strong letters are right-to-left, 'ltr' if
 * most are left-to-right, 'none' if there are no letters. Isolated text is skipped, as in
 * firstStrong. Opt-in alternative to the first-strong rule (option detect: 'majority').
 */
export function majorityStrong(text) {
  let rtl = 0;
  let ltr = 0;
  let depth = 0;
  for (const ch of text) {
    const c = ch.codePointAt(0);
    if (c >= 0x2066 && c <= 0x2068) { depth++; continue; }
    if (c === 0x2069) { if (depth > 0) depth--; continue; }
    if (depth > 0) continue;
    if (c >= 0x202a && c <= 0x202e) continue;
    if (RTL_NON_LETTERS.test(ch)) { rtl++; continue; }
    if (!/\p{L}/u.test(ch)) continue;
    if (RTL_LETTERS.test(ch)) rtl++; else ltr++;
  }
  if (rtl === 0 && ltr === 0) return 'none';
  return rtl > ltr ? 'rtl' : ltr > rtl ? 'ltr' : 'none';
}

/** Detector for an option value: 'first' (default) or 'majority'. */
export function detector(name) {
  return name === 'majority' ? majorityStrong : firstStrong;
}
