<div align="center">

# arabic-ai-kit

### Right-to-left direction for mixed Arabic and English AI output

[![test](https://img.shields.io/github/actions/workflow/status/KhodorRifaii/arabic-ai-kit/test.yml?style=for-the-badge&label=tests)](https://github.com/KhodorRifaii/arabic-ai-kit/actions/workflows/test.yml)
[![npm](https://img.shields.io/npm/v/arabic-ai-kit?style=for-the-badge&color=cb3837)](https://www.npmjs.com/package/arabic-ai-kit)
[![license](https://img.shields.io/badge/license-MIT-2ea44f?style=for-the-badge)](LICENSE)
[![node](https://img.shields.io/badge/node-%3E%3D20.19-339933?style=for-the-badge)](package.json)

[**Live demo**](https://khodorrifaii.github.io/arabic-ai-kit/docs/demo.html) · [**npm**](https://www.npmjs.com/package/arabic-ai-kit) · [**Issues**](https://github.com/KhodorRifaii/arabic-ai-kit/issues)

<br>

<img src="docs/before-after.png" alt="The same Arabic and English answer: a plain Markdown renderer puts the list and table on the wrong side; arabic-ai-kit puts them on the right" width="720">

</div>

Models answer in Arabic and English in one message. Bullets, numbered steps, tables and quotes end up on the wrong side, and a plain Markdown renderer cannot tell which side a line of `123` belongs on. **arabic-ai-kit** turns the Markdown into HTML with the right `dir` on every block.

---

## ✨ Quick start

```bash
npm install arabic-ai-kit
```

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

Needs Node.js 20.19 or newer. No CSS is needed for the direction to work.

## 🧭 Why it is right

- **Each block gets its own direction.** Paragraphs and table cells use `dir="auto"`, so the browser follows the first strong letter.
- **Neutral content sits with its container.** A bare number, an emoji or `٣٠٪` inside an Arabic table or list takes the direction of that table or list, so it lines up with its neighbours.
- **Whole tables and lists are consistent.** Lists, quotes and tables get one fixed direction, which stops the columns from flipping from row to row.
- **Code stays left to right.** Code blocks and inline code are always `ltr`, so commands and identifiers never reorder inside Arabic text.
- **Explicit bidi marks count.** LRM, RLM and ALM are respected, and bidi isolates inside a block do not decide its direction.
- **Fast on long answers.** A 2 MB document renders in about 100 ms, and streaming works by rendering the text so far on each update.

## ⚙️ Options

```js
render(markdown, { dir: 'rtl', images: false });
```

| Option | Values | Default | What it does |
|---|---|---|---|
| `dir` | `'auto'`, `'rtl'`, `'ltr'` | `'auto'` | Direction for top-level blocks that have no strong letter (for example a lone number). Use `'rtl'` when the whole chat UI is right-to-left. |
| `images` | `true`, `false` | `true` | `false` shows image alt text instead of `<img>`. Use it for untrusted model output: an image URL makes the browser send a request, which a prompt-injected answer could use to leak data. |
| `detect` | `'first'`, `'majority'` | `'first'` | How the direction of a block is chosen. `'first'` uses the first strong letter. `'majority'` uses the majority of letters, so an Arabic sentence that starts with an English word (for example `Zoom الاجتماع اليوم`) gets the Arabic direction. |
| `breaks` | `true`, `false` | `false` | A single newline starts a new line, for pasted chat text. In `renderTerminal` each line is a line. In `render` each line becomes its own block, so each line gets its own direction. Markdown block syntax (lists, quotes, headings) still applies. |

Other behaviour:

- `render(null)` and `render(undefined)` return `''`.
- Any other non-string input throws a `TypeError`, and so do invalid option values.
- Raw HTML in the input is escaped. There is no sanitiser, so do not enable raw HTML output in your own renderer without one.

`renderTerminal` accepts `{ detect, breaks }`, and `render` accepts `{ detect, breaks }` as well as the options above. Each option has a default that keeps the behaviour shown above.

## 🖥️ Terminal output

```js
import { renderTerminal } from 'arabic-ai-kit';

process.stdout.write(renderTerminal('- عنصر أول\n- item two\n'));
```

`renderTerminal` returns plain text with one line per block: bullets or numbers for lists, a bar for quotes, indented code, and tables as rows with cells joined by `│`. Each line is wrapped in a Unicode isolate, so terminals that run the bidi algorithm show it in the right direction. Terminals without bidi support show the text in logical order, so mixed Arabic lines read badly there.

Control characters, escape sequences and invisible characters from the input are removed, so model output cannot change your terminal's colours, title or clipboard.

## 🔌 Works with

### React

```jsx
import { useMemo } from 'react';
import { render } from 'arabic-ai-kit';

export function Answer({ text, streaming }) {
  // Re-render the full text on every update; the direction follows the text as it grows.
  const html = useMemo(() => render(text, { images: false, detect: 'majority' }), [text]);
  return <div className="answer" dangerouslySetInnerHTML={{ __html: html }} />;
}
```

The output is already escaped and has no scripts, so `dangerouslySetInnerHTML` is safe for model output as long as you keep `images: false` for untrusted answers.

### Plain HTML

```html
<script type="importmap">
  { "imports": { "markdown-it": "https://cdn.jsdelivr.net/npm/markdown-it@15.0.3/+esm" } }
</script>
<div id="answer"></div>
<script type="module">
  import { render } from 'https://cdn.jsdelivr.net/npm/arabic-ai-kit@1.1.0/src/index.js';
  document.getElementById('answer').innerHTML = render('اسمي Omar\n\n- عنصر أول\n- item two');
</script>
```

### Other

- **Chat UIs in React, Vue, Svelte or plain HTML.** Call `render` on the message text and insert the result.
- **Streaming answers.** Call `render` on the full text so far each time a chunk arrives; the direction updates as the text grows.
- **CLI tools.** Use `renderTerminal` for the output.
- **AI assistants.** The repository includes a [`SKILL.md`](SKILL.md), so an assistant that reads skills can apply the same rules. To install it as an agent skill, copy the repository folder into your agent's skills folder, for example `~/.claude/skills/arabic-ai-kit`.

## 🔍 How the direction is chosen

The first character with a strong direction decides the block. Arabic, Hebrew, Persian and Urdu letters are right-to-left. Latin, Cyrillic and most other letters are left-to-right. Digits, punctuation, spaces and emoji are skipped.

| Block | Direction |
|---|---|
| Paragraph, heading, table cell | `dir="auto"` when it has a strong letter, otherwise its container's direction |
| List, list item, quote, table | fixed `rtl` or `ltr` from its own text, otherwise its container's direction |
| Code (block and inline) | always `ltr` |
| Top level, nothing strong | `dir="auto"`, or the `dir` option |

## 🧩 Alternatives

| Package | What it is | When to pick it instead |
|---|---|---|
| [markdown-it-bidi](https://github.com/ahangarha/markdown-it-bidi) | markdown-it plugin for bidi output | You already use markdown-it and want a plugin rather than a standalone renderer. |
| [rtl-md](https://github.com/mamal72/rtl-md) | Markdown to HTML with per-element direction | You want a ready-made converter for RTL languages. |

`arabic-ai-kit` adds a terminal renderer, a browser-checked test suite (367 blocks), options for untrusted output, and 108 fixtures in the repository that you can reuse for any renderer.

## 🧪 Tests

<details>
<summary>Commands</summary>

```bash
npm install
npm test              # 108 fixture cases and the unit tests
npm run test:big      # generated documents up to 10,000 blocks, long streams, timing
npm run test:browser  # real Chromium: every fixture block's direction (needs Playwright)
```

</details>

- `npm test` checks each block's `dir` attribute and the direction a browser would compute.
- `npm run test:big` builds large documents in memory from fixed seeds and prints render time.
- `npm run test:browser` renders every fixture block in Chromium and compares the computed direction. It runs in CI on every push.

The fixtures are plain JSON, described in [`fixtures/README.md`](fixtures/README.md). They are in the repository (not in the npm package), so you can reuse them to test any other renderer's bidi handling.

## 🚧 Limits

- Nesting deeper than about 100 levels (quotes or list items) is cut off by markdown-it's default limit. Text beyond it is dropped.
- Streaming re-renders the whole text on every update: about 60 ms per megabyte. Typical answers under 100 KB are fine; for very long documents, render in chunks or throttle the updates.
- Direction follows the first-strong rule by default, not the full Unicode bidi algorithm. `detect: 'majority'` counts words; URLs and e-mail addresses are not counted as words. A tie on a paragraph leaves the direction to the browser; a tie on a top-level quote, list or table uses its first strong letter. A line with more Latin words than Arabic ones may still go left-to-right.
- With `breaks`, lines that look like Markdown (starting with `-`, `>` or `#`) keep their Markdown meaning.
- Terminal output depends on the terminal's bidi support.
- Markdown is whatever `markdown-it` supports by default (CommonMark plus tables). Arabic-Indic numbers at the start of a line (`١.`) are not recognised as list markers; use `1.`.

Open problems are tracked in [Issues](https://github.com/KhodorRifaii/arabic-ai-kit/issues).

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security problems: see [SECURITY.md](SECURITY.md).

## 📄 License

[MIT](LICENSE) © Khodor Rifaii
