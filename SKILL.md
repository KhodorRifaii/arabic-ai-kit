---
name: arabic-ai-kit
description: Make mixed Arabic and English text display in the right direction. Use when rendering chat or LLM output that mixes Arabic (or Hebrew, Persian, Urdu) with English, when converting Markdown to HTML with correct dir attributes, when lists, tables, blockquotes or code flip direction wrongly, or when streaming chat text that changes direction as it grows.
---

# arabic-ai-kit

Turns Markdown into HTML where every block has the correct `dir` attribute, so mixed right-to-left (Arabic, Hebrew, Persian, Urdu) and left-to-right text (English, Cyrillic, and so on) read correctly.

## When to use it

- A chat or web UI shows LLM answers that mix Arabic and English, and bullets, numbers, tables or quotes land on the wrong side.
- Code, commands or URLs inside Arabic text get reordered or flipped.
- Text is streamed token by token and the direction must stay right at every step.
- You need test cases for a renderer's bidi handling. The fixtures are plain JSON and work with any renderer.

Not covered: terminal output and anything that is not HTML.

## The rule (apply this to any text)

1. Find the first character with a strong direction. Arabic, Hebrew and Persian letters, and strong RTL symbols such as the Arabic question mark, are RTL. Other letters are LTR.
2. Digits, punctuation, spaces and emoji are skipped.
3. A block with no strong character takes its container's direction (table, list item or quote); at the top level it gets `dir="auto"`. Explicit bidi marks count: LRM is ltr, RLM and ALM are rtl.

## How to call it

```js
import { render } from './src/index.js';   // one dependency: markdown-it

const html = render(markdownText);
```

`render(markdown)` returns HTML. Its `dir` attributes:

| Element | Attribute |
|---|---|
| `p`, `h1`–`h6`, `th`, `td` | `dir="auto"`, or the container's direction when the block has no strong letter |
| `ul`, `ol`, `li`, `blockquote`, `table` | `dir="rtl"` or `dir="ltr"` from the first strong character of the element's own text; if none, the enclosing container's direction (`auto` at the top level) |
| A list item with no text of its own that only holds a nested list | inherits the enclosing list's direction |
| `pre`, `code` (block and inline) | `dir="ltr"`, always |

Do not replace the container values with `auto`. `auto` skips any descendant that has its own `dir`, and every `li`, `p`, `td` and `th` has one, so the container would compute LTR.

Images: `render(md, { images: false })` shows image alt text instead of `<img>`. Use it for untrusted model output. Raw HTML is escaped; there is no sanitiser.

## Streaming

Call `render` on the full text so far at every update. Rendering is fast (about 100 ms for a 2 MB document), and the direction recomputes as characters arrive. Do not try to patch HTML incrementally.

## Verify after a change

```
npm install
npm test            # 108 fixture cases
npm run test:big    # volume and streaming checks
```

Optional real-browser check: `npm i -D playwright && node test/browser.mjs` (renders each block in Chromium and compares computed direction; last run 367/367).

To add a case, create a JSON file in `fixtures/cases`. Its fields are described in `fixtures/README.md`: `id`, `description`, `markdown` (or `chunks`), and `blocks` with `type`, `match`, `expected_dir` and `expected_attr`.

## Known limits

- No terminal adapter.
- Uses the first-strong rule, not the full Unicode bidi algorithm. Unusual mixes (for example an RTL run inside an LTR block) are left to the browser.
- Markdown is whatever markdown-it supports by default (CommonMark plus tables). Raw HTML in the input is escaped, not rendered.
