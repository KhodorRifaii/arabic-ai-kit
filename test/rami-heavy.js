// Heavy-input and real-person tests (added in a QA stress pass).
// Part A fails today (real defects), part B guards behaviour that already holds, part C records
// design gaps as `todo` tests: they run and print, but do not fail the suite.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFragment } from 'parse5';
import { render, renderTerminal } from '../src/index.js';
import { elements, text, effective } from './lib.js';
import { MESSAGES, ANSWERS } from './rami-corpus.js';

const ms = (fn) => { const t = performance.now(); const r = fn(); return [performance.now() - t, r]; };
const find = (html, tag, sub) => elements(parseFragment(html)).find((e) => e.tagName === tag && text(e).includes(sub));
// A terminal line may hold at most one isolate pair (RLI/LRI ... PDI) and never a stray control.
const BAD_CHARS = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u206a-\u206f\u{e0000}-\u{e007f}]/u;
function checkTerminal(out, label) {
  for (const line of out.split('\n')) {
    const open = (line.match(/[\u2066-\u2068]/g) ?? []).length;
    const close = (line.match(/\u2069/g) ?? []).length;
    assert.ok(open <= 1 && open === close, `${label}: ${open} openers, ${close} closers in ${JSON.stringify(line.slice(0, 80))}`);
    assert.ok(!BAD_CHARS.test(line), `${label}: control or hidden character in ${JSON.stringify(line.slice(0, 80))}`);
  }
}

// ---- A. real defects (A1 to A3 fail on main; A4 to A6 are todo, see the note) ---------------------------------------------------

test('A1 renderTerminal does not throw on a list of 150,000 items', () => {
  // out.push(...renderList()) spreads the whole list as call arguments: RangeError above ~123k items.
  const md = '- a\n'.repeat(150_000);
  assert.doesNotThrow(() => renderTerminal(md));
  assert.equal(renderTerminal(md).split('\n').filter(Boolean).length, 150_000);
});

test('A2 renderTerminal does not throw on a nested list with 150,000 items', () => {
  const md = '- x\n' + '  - y\n'.repeat(150_000);
  assert.doesNotThrow(() => renderTerminal(md));
});

test('A3 renderTerminal time grows roughly linearly with the number of links (60,000 links < 2 s)', () => {
  // inlineText() calls out.slice(link.start) on a growing string for every link: quadratic.
  // About 5 s on main; 0.15 s with a parts array.
  const md = '[مرحبا](http://a.b/c) '.repeat(60_000);
  const [t] = ms(() => renderTerminal(md));
  assert.ok(t < 2000, `${Math.round(t)} ms for 60,000 links (render() needs ~120 ms)`);
});

// markdown-it stops parsing blocks at maxNesting (default 100) and drops the rest without a sign:
// 100 nested quotes, or about 50 nested list levels. Raising maxNesting is not free: the same limit
// bounds the link-label scan, so 1 MB of "[" takes 0.9 s at 100, 1.9 s at 250 and 4.4 s at 600.
// So these three stay `todo`: the minimum is to document the limit, ideally to warn when it is hit.
const LIMIT = 'markdown-it maxNesting 100 drops deeper blocks silently (raising it makes bracket floods slower)';

test('A4 render keeps the text of a 500-deep blockquote', { todo: LIMIT }, () => {
  assert.ok(render('> '.repeat(500) + 'مرحبا hello\n').includes('مرحبا hello'), 'text lost in render()');
});

test('A5 renderTerminal keeps the text of a 500-deep blockquote', { todo: LIMIT }, () => {
  assert.ok(renderTerminal('> '.repeat(500) + 'مرحبا hello\n').includes('مرحبا hello'), 'text lost in renderTerminal()');
});

test('A6 a 60-level nested list keeps its last item in render and renderTerminal', { todo: LIMIT }, () => {
  let md = '';
  for (let i = 0; i < 60; i++) md += '  '.repeat(i) + '- level ' + i + '\n';
  md += '  '.repeat(60) + '- مرحبا LAST\n';
  assert.ok(render(md).includes('LAST'), 'render() dropped the deepest item');
  assert.ok(renderTerminal(md).includes('LAST'), 'renderTerminal() dropped the deepest item');
});

test('B0 quotes nested 90 deep and lists nested 40 deep keep their text (just under the limit)', () => {
  const q = '> '.repeat(90) + 'مرحبا hello\n';
  assert.ok(render(q).includes('مرحبا hello') && renderTerminal(q).includes('مرحبا hello'));
  let l = '';
  for (let i = 0; i < 40; i++) l += '  '.repeat(i) + '- level ' + i + '\n';
  l += '  '.repeat(40) + '- مرحبا LAST\n';
  assert.ok(render(l).includes('LAST') && renderTerminal(l).includes('LAST'));
});

// ---- B. guards (these pass today) -----------------------------------------------------------

const rep = (s, n) => s.repeat(Math.ceil(n / s.length)).slice(0, n);
const MB = 1 << 20;
const PATHOLOGICAL = {
  emoji: rep('😀', MB), zwj: rep('👨\u200d👩\u200d👧\u200d👦', MB), 'rlm-lrm': rep('\u200f\u200e', MB),
  'bracket pair': rep('[]', MB), 'open bracket': rep('[', MB), backticks: rep('`', MB),
  'backtick runs': rep('`` ` ', MB), 'deep emphasis': '*_'.repeat(MB / 4) + 'x' + '_*'.repeat(MB / 4),
  'bidi isolates': rep('\u2067\u2066', MB), 'html chars': rep('<&', MB), 'hard breaks': rep('a  \n', MB),
  'wide table row': '|' + 'a|'.repeat(MB / 4) + '\n|' + '-|'.repeat(MB / 4) + '\n|' + 'b|'.repeat(MB / 4) + '\n',
};
for (const [name, md] of Object.entries(PATHOLOGICAL)) {
  test(`B1 1 MB of ${name}: never throws, finishes in 5 s, terminal output keeps one isolate per line`, () => {
    const [t1] = ms(() => render(md));
    const [t2, out] = ms(() => renderTerminal(md));
    assert.ok(t1 < 5000 && t2 < 5000, `render ${Math.round(t1)} ms, renderTerminal ${Math.round(t2)} ms`);
    checkTerminal(out, name);
  });
}

test('B2 50,000-row Arabic/English table and 20,000 nested list items render in time, rows stay one line', () => {
  let t = '| الاسم | Price |\n|---|---|\n';
  for (let i = 0; i < 50_000; i++) t += `| ${i % 2 ? 'منتج ' + i : 'Item ' + i} | ${i} SAR |\n`;
  const [t1, out] = ms(() => renderTerminal(t));
  assert.ok(t1 < 5000, `${Math.round(t1)} ms`);
  assert.equal(out.split('\n').filter(Boolean).length, 50_001);
  checkTerminal(out, 'table');
  let l = '';
  for (let i = 0; i < 20_000; i++) l += '  '.repeat(i % 6) + `- ${i % 2 ? 'عنصر' : 'item'} ${i}\n`;
  const [t2, out2] = ms(() => renderTerminal(l));
  assert.ok(t2 < 5000 && render(l).length > 0, `${Math.round(t2)} ms`);
  checkTerminal(out2, 'list');
});

test('B3 streaming a 150 KB document in 200 growing prefixes stays under 20 s in total', () => {
  const unit = '## عنوان 12\nهذا نص عربي مع RAG و pgvector.\n\n- عنصر\n- item `code`\n\n| أ | B |\n|---|---|\n| 1 | ٢ |\n\n';
  const doc = unit.repeat(Math.ceil(150_000 / unit.length));
  const [t] = ms(() => {
    for (let k = 1; k <= 200; k++) { const p = doc.slice(0, Math.floor((doc.length * k) / 200)); render(p); renderTerminal(p); }
  });
  assert.ok(t < 20_000, `${Math.round(t)} ms`);
});

test('B4 30,000 seeded random documents: render and renderTerminal never throw, terminal lines stay clean', () => {
  const toks = ['مرحبا', 'hello', '123', '٣٠٪', '😀', '👨\u200d👩\u200d👧', '\u200f', '\u200e', '\u061c', '\u2067', '\u2066', '\u2069', '\u202e', '\n', '\n\n', '  \n', '- ', '1. ', '> ', '| a | b |\n|---|---|\n', '`', '```\n', '*', '**', '_', '[a](http://x)', '[', '](', '![x](y)', '# ', '&#10;', '<b>', '\t', '\u0007', '\u001b[31m', '\u2028', '\u0085', '\u206a', '\u{e0041}', '|', '---\n', ' ', 'a', 'ب', 'א', '«', '•'];
  let seed = 12345;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 30_000; i++) {
    let s = '';
    const n = 1 + Math.floor(rnd() * 40);
    for (let j = 0; j < n; j++) s += toks[Math.floor(rnd() * toks.length)];
    render(s);
    checkTerminal(renderTerminal(s), JSON.stringify(s));
  }
});

test('B5 the 50 chat messages and 10 AI answers render, and the terminal output loses no word', () => {
  const words = (s) => s.replace(/```\w*/g, '').match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}'_.@/:-]*/gu) ?? [];
  const MD_ONLY = new Set(['urgent_']); // `_urgent_` is emphasis: the underscore is syntax
  for (const { id, md } of [...MESSAGES, ...ANSWERS]) {
    render(md);
    const out = renderTerminal(md);
    checkTerminal(out, String(id));
    const plain = out.replace(/[\u2066-\u2069]/g, '');
    for (const w of new Set(words(md))) if (!MD_ONLY.has(w)) assert.ok(plain.includes(w), `${id}: "${w}" missing from the terminal output`);
  }
});

test('B6 raw HTML in a message stays escaped', () => {
  const html = render('اضغط <b>هنا</b> أو <script>alert(1)</script> للمتابعة');
  assert.ok(!/<(b|script)>/.test(html), html);
});

// ---- C. design gaps (todo: they run, they do not fail the suite) -----------------------------
// A reader decides the direction of a sentence by the language it is written in. The kit uses the
// first strong letter, so an Arabic sentence that starts with a Latin term (Zoom, API, a URL)
// becomes ltr and renders left-aligned with its Arabic runs in the wrong order.

const GAP = 'first-strong picks ltr for an Arabic sentence that starts with a Latin term';
for (const [label, md, tag, sub] of [
  ['brand first', 'Zoom الاجتماع اليوم الساعة ٥ العصر، لا تتأخر', 'p', 'الاجتماع'],
  ['acronym first', 'API هو واجهة برمجة التطبيقات، وبيسمح للتطبيقات تتواصل مع بعض', 'p', 'واجهة'],
  ['parenthesis first', '(ChatGPT) أداة ممتازة للكتابة والبرمجة', 'p', 'أداة'],
  ['url first', 'https://youtu.be/abc123 شوف هالفيديو مرة', 'p', 'شوف'],
  ['@mention first', '@khodor شو رأيك بالعرض؟ #عاجل', 'p', 'رأيك'],
  ['heading with Latin start', '# Debugging في React: لماذا لا يتحدث الـ state؟', 'h1', 'لماذا'],
]) {
  // Majority mode (detect: 'majority') is the opt-in fix for this case.
  test(`C1 ${label}: a mostly Arabic ${tag} is rtl with detect majority`, () => {
    const e = find(render(md, { detect: 'majority' }), tag, sub);
    assert.equal(effective(e), 'rtl');
  });
}

test('C2 an Arabic list keeps one direction when one item starts with an English label (detect majority)', () => {
  const html = render('1. **Oven temperature**: الفرن أسخن أو أبرد من المعروض\n2. فتح باب الفرن قبل مرور 25 دقيقة\n3. الإفراط في خفق العجين', { detect: 'majority' });
  const dirs = elements(parseFragment(html)).filter((e) => e.tagName === 'li').map(effective);
  assert.deepEqual(dirs, ['rtl', 'rtl', 'rtl']);
});

test('C3 pasted "•" lines are separate lines in the terminal with breaks: true', () => {
  assert.equal(renderTerminal('• الحليب\n• Bread\n• ٣ بيضات\n• Olive oil زيت زيتون', { breaks: true }).split('\n').filter(Boolean).length, 4);
});

test('C4 Arabic-Indic numbered lines ("١. ٢. ٣.") become a list', { todo: 'CommonMark only knows ASCII digits: the three steps collapse into one paragraph' }, () => {
  const els = elements(parseFragment(render('١. افتح الإعدادات\n٢. اختر Wi-Fi\n٣. اكتب كلمة المرور')));
  assert.equal(els.filter((e) => e.tagName === 'li').length, 3);
});
