# Changelog

## 1.1.0

- Terminal output: `renderTerminal()` returns plain text with one line per block, bullets or numbers, quote bars, indented code and tables. Control characters and hidden Unicode from the input are removed.
- Options: `detect: 'majority'` (word-majority direction, for Arabic sentences that start with an English word) and `breaks: true` (single newlines start new lines; in HTML each line is its own block).
- Options are checked: unknown keys and non-object options throw a `TypeError`.
- Fixes: neutral numbers, emoji and percentages inside Arabic tables and lists follow their container; LRM, RLM and ALM are respected; bidi isolates inside a block do not decide its direction; tables keep one direction per table.
- TypeScript types (`src/index.d.ts`).
- Stress-tested: linear time on large inputs, no crash on very long lists.

## 1.0.0

- First release: `render()` with `dir`, `images` options; MIT license; Node.js 20.19+.
