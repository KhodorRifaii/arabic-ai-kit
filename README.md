# arabic-ai-kit

[![test](https://github.com/KhodorRifaii/arabic-ai-kit/actions/workflows/test.yml/badge.svg)](https://github.com/KhodorRifaii/arabic-ai-kit/actions/workflows/test.yml)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Show mixed Arabic and English AI chat output in the right direction.

![The same Arabic and English answer: a plain Markdown renderer puts the list and table on the wrong side; arabic-ai-kit puts them on the right](docs/before-after.png)

```bash
npm install arabic-ai-kit
```

When an LLM answers in Arabic and English in the same message, bullets, numbered steps, tables and quotes often land on the wrong side, and code gets reordered. `arabic-ai-kit` turns Markdown into HTML with the correct `dir` attribute on every block, so each part of the answer reads the right way.

```js
import { render } from 'arabic-ai-kit';

render('اسمي Omar\n\n- عنصر أول\n- item two\n');
```

```html
<p dir="auto">اسمي Omar</p>
<ul dir="rtl">
<li dir="rtl">عنصر أول</li>
<li dir="ltr">item two</li>
</ul>
```

## What it does

- **Paragraphs, headings and table cells** (`p`, `h1`–`h6`, `th`, `td`): `dir="auto"`, so the browser picks the direction from the first strong letter. A block with no strong letter of its own (a bare number, an emoji, `٣٠٪`) takes the direction of its container instead, so it sits on the same side as its table, list item or quote.
- **Lists, blockquotes and tables** (`ul`, `ol`, `li`, `blockquote`, `table`): a fixed `rtl` or `ltr` taken from the first strong letter of their own text. A fixed value is needed because `dir="auto"` on a container ignores children that have their own `dir`, so the container would always fall back to left-to-right.
- **Code** (`pre`, `code`, blocks and inline): always `ltr`, so code never flips inside Arabic text.
- **Streaming:** call `render` on the full text so far each time a chunk arrives. Rendering a 2 MB document takes about 100 ms, and the direction updates as the text grows.

The rule behind it: the first character with a strong direction decides the block. Arabic, Hebrew, Persian and Urdu letters are right-to-left; Latin, Cyrillic and most other letters are left-to-right. Digits, punctuation, spaces and emoji are skipped. A block with no strong letter takes its container's direction (table, list item or quote). At the top level, where there is no container, it gets `dir="auto"`.

## Install

This is a small ES module with one runtime dependency, `markdown-it`. It needs Node.js 20.19 or newer.

```bash
npm install arabic-ai-kit
```

To develop or run the tests:

```bash
git clone https://github.com/KhodorRifaii/arabic-ai-kit.git
cd arabic-ai-kit
npm install
```

## Use

```js
import { render } from 'arabic-ai-kit';

const html = render(markdownFromTheModel);
```

Options:

- `render(markdown, { dir: 'rtl' | 'ltr' | 'auto' })` sets the direction of top-level blocks with no strong letter of their own (paragraphs, headings, lists, tables, quotes). The default is `'auto'`. Use `'rtl'` when the whole chat UI is right-to-left.
- `render(markdown, { images: false })` shows image syntax as its alt text, with no `<img>` in the output. Use it when the model's output is untrusted: an image URL makes the browser send a request, which a prompt-injected answer could use to leak data.
- `render(null)` and `render(undefined)` return `''`. Other non-strings throw a `TypeError`.

Raw HTML in the input is escaped, and there is no sanitiser; links with `javascript:` URLs get no live `href`.

Put the result inside any page or component that renders HTML. The output is plain HTML; no CSS is needed for the direction to work.

## Terminal output

`renderTerminal(markdown)` returns plain text for a terminal: one line per block, bullets or numbers for lists, a bar for quotes, indented code, and no Markdown syntax. Each line's text is wrapped in a Unicode isolate (RLI for right-to-left, LRI for left-to-right), so terminals that run the bidi algorithm show it in the right direction. Terminals without bidi support show the text as it is.

```js
import { renderTerminal } from 'arabic-ai-kit';
process.stdout.write(renderTerminal('- عنصر أول\n- item two\n'));
```

## Tests

```bash
npm test            # 108 fixture cases, about 0.1 s
npm run test:big    # generated documents up to 10,000 blocks, long streams, timing
npm i -D playwright && node test/browser.mjs   # real Chromium check (optional)
```

- `npm test` renders every case in `fixtures/cases` and checks each block's `dir` attribute and the direction a browser would compute.
- `npm run test:big` builds large documents in memory from fixed seeds, streams long messages in prefixes, and prints render time. Nothing is written to disk.
- `test/browser.mjs` renders every fixture block in Chromium and compares the computed direction. Last run: 367 of 367 blocks match.

The browser demo is at `docs/demo.html`. Run `python3 -m http.server` in the repo root and open `/docs/demo.html`; it needs a local server because it imports modules.

The fixture format is described in [`fixtures/README.md`](fixtures/README.md). The fixtures are plain JSON, so you can reuse them to test any other renderer's bidi handling.

## Project layout

```
src/index.js      render(): markdown-it plugin that sets the dir attributes
src/bidi.js       first-strong-character detection
src/rtl-chars.js  right-to-left character ranges
fixtures/cases/   one JSON file per scenario (108 cases)
test/             run.js (fixtures), big.js (volume), browser.mjs (Chromium), generate.js, lib.js
SKILL.md          the same guidance written for an AI assistant to load
```

## Limits

- Terminal output depends on the terminal's bidi support. Terminals without it show the isolated text in logical order.
- Direction follows the first-strong rule only. It is not the full Unicode bidi algorithm, so unusual mixes (an RTL run inside an LTR block, for example) are left to the browser.
- Markdown is whatever `markdown-it` supports by default (CommonMark plus tables). Raw HTML in the input is escaped, not rendered.

## License

MIT. See [LICENSE](LICENSE).
