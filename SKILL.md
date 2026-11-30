---
name: arabic-ai-kit
description: Fix right-to-left (RTL) and bidi direction for mixed Arabic, Hebrew, Persian or Urdu and English text with this Node.js library. Turns Markdown or LLM chat output, including streaming answers, into HTML where every paragraph, list, table, quote and code block has the correct dir, and into plain terminal output. Use when chat or LLM answers mix right-to-left and English text and bullets, numbers, tables or quotes land on the wrong side, or when code or URLs inside Arabic text get reordered.
---

# arabic-ai-kit

Turns Markdown into HTML where every block has the correct `dir` attribute, and into plain terminal text with the same direction rules. Mixed right-to-left (Arabic, Hebrew, Persian, Urdu) and left-to-right text (English, Cyrillic, and so on) read correctly.

## When to use it

- A chat or web UI shows LLM answers that mix Arabic and English, and bullets, numbers, tables or quotes land on the wrong side.
- Code, commands or URLs inside Arabic text get reordered or flipped.
- Text is streamed token by token and the direction must stay right at every step.
- A CLI or terminal tool prints mixed Arabic and English answers.
- You need test cases for a renderer's bidi handling. The fixtures are plain JSON and work with any renderer.

## Setup (once)

Requires Node.js 20.19 or newer.

- As a skill: `cd ~/.claude/skills/arabic-ai-kit && npm ci`
- In an app: `npm i arabic-ai-kit`

## How to call it

In an app:

```js
import { render, renderTerminal } from 'arabic-ai-kit';

const html = render(markdownText);
```

From the skill folder (for a script placed there):

```js
import { render } from './src/index.js';
```

From anywhere, use the absolute path, for example `~/.claude/skills/arabic-ai-kit/src/index.js`.

`render(markdown, options)` returns HTML. Its `dir` attributes:

| Element | Attribute |
|---|---|
| `p`, `h1`–`h6`, `th`, `td` | `dir="auto"`, or the container's direction when the block has no strong letter |
| `ul`, `ol`, `li`, `blockquote`, `table` | `dir="rtl"` or `dir="ltr"` from the first strong character of the element's own text; if none, the enclosing container's direction (`auto` at the top level) |
| A list item with no text of its own that only holds a nested list | inherits the enclosing list's direction |
| `pre`, `code` (block and inline) | `dir="ltr"`, always |

Do not replace the container values with `auto`. `auto` skips any descendant that has its own `dir`, and every `li`, `p`, `td` and `th` has one, so the container would compute LTR.

Options:

- `dir`: `'auto'` (default), `'rtl'` or `'ltr'`. Direction for top-level blocks with no strong letter (for example a lone number). Use `'rtl'` when the whole chat UI is right-to-left.
- `images`: `false` shows image alt text instead of `<img>`. Use it for untrusted model output.
- `detect`: `'first'` (default, first strong letter) or `'majority'` (majority of letters; use it when an Arabic sentence starts with an English word).
- `breaks`: `true` makes a single newline a line break (for pasted chat text).

`render(null)` and `render(undefined)` return `''`. Other non-strings throw a `TypeError`. Raw HTML is escaped; there is no sanitiser.

## Terminal output

```js
import { renderTerminal } from 'arabic-ai-kit';
process.stdout.write(renderTerminal(markdownText));
```

`renderTerminal` returns plain text, one line per block: bullets or numbers for lists, a bar for quotes, indented code, tables as rows with cells joined by `│`. Each line is wrapped in a Unicode isolate for its direction. It removes Markdown syntax, control characters and escape sequences from the input. Terminals without bidi support show mixed lines in logical order.

## Streaming

Call `render` on the full text so far at every update. Rendering is fast (about 100 ms for a 2 MB document), and the direction recomputes as characters arrive. Do not try to patch HTML incrementally.

## The rule (apply this to any text)

1. Find the first character with a strong direction. Arabic, Hebrew and Persian letters, and strong RTL symbols such as the Arabic question mark, are RTL. Other letters are LTR.
2. Digits, punctuation, spaces and emoji are skipped.
3. Characters inside bidi isolates do not count.
4. A block with no strong character takes its container's direction (table, list item or quote); at the top level it gets `dir="auto"` or the `dir` option. Explicit bidi marks count: LRM is ltr, RLM and ALM are rtl.

## Verify after a change

```
npm test                # 108 fixture cases and unit tests
npm run test:big        # volume and streaming checks
npm run test:browser    # every fixture block in Chromium (run npx playwright install chromium if missing)
```

To add a case, create a JSON file in `fixtures/cases`. Its fields are described in `fixtures/README.md`: `id`, `description`, `markdown` (or `chunks`), and `blocks` with `type`, `match`, `expected_dir` and `expected_attr`.

## Known limits

- Uses the first-strong rule, not the full Unicode bidi algorithm. Unusual mixes are left to the browser.
- Terminal direction depends on the terminal's bidi support.
- Markdown is whatever markdown-it supports by default (CommonMark plus tables).
