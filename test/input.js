// Input handling: nullish, wrong types, CRLF, very long lines.
import test from 'node:test';
import assert from 'node:assert/strict';
import { render, renderTerminal } from '../src/index.js';

test('render(undefined) and render(null) return an empty string', () => {
  assert.equal(render(undefined), '');
  assert.equal(render(null), '');
});

test('render(5) throws TypeError', () => {
  assert.throws(() => render(5), TypeError);
});

test('render({}) throws TypeError', () => {
  assert.throws(() => render({}), TypeError);
});

test('CRLF input renders the same as LF', () => {
  const lf = 'مرحبا\n\n- عنصر\n';
  assert.equal(render(lf.replace(/\n/g, '\r\n')), render(lf));
});

test('a 200 KB single line renders correctly in under 1 second', () => {
  const line = 'مرحبا '.repeat(Math.ceil(200000 / 'مرحبا '.length)) + 'end';
  const t = Date.now();
  const html = render(line);
  const ms = Date.now() - t;
  assert.ok(ms < 1000, `took ${ms} ms`);
  assert.ok(html.startsWith('<p dir="auto">مرحبا'), html.slice(0, 40));
  assert.ok(html.trimEnd().endsWith('end</p>'));
  assert.equal(html.match(/<p /g).length, 1);
});

test('dir option sets the direction of top-level neutral blocks', () => {
  assert.equal(render('123', { dir: 'rtl' }), '<p dir="rtl">123</p>\n');
  assert.equal(render('123', { dir: 'auto' }), '<p dir="auto">123</p>\n');
  assert.equal(render('مرحبا', { dir: 'ltr' }), '<p dir="auto">مرحبا</p>\n', 'strong text keeps auto');
  assert.throws(() => render('x', { dir: 'up' }), TypeError);
});

test('bidi isolates do not decide the direction of the text around them', () => {
  // Isolated English inside an Arabic item: the item is rtl.
  assert.match(render('- \u2067hello\u2069 مرحبا'), /<li dir="rtl">/);
  // Only isolated English: the item follows the default, not the isolate.
  assert.match(render('- \u2066abc\u2069 123', { dir: 'rtl' }), /<li dir="rtl">/);
  // Embedding controls are skipped, so the Arabic letter decides.
  assert.match(render('- \u202Bمرحبا\u202C'), /<li dir="rtl">/);
});

test('terminal output: one line per block, isolates by direction, no markdown syntax', () => {
  const out = renderTerminal('# مرحبا\n\n- عنصر أول\n- item two\n\n1. خطوة\n');
  assert.equal(out, '\u2067مرحبا\u2069\n• \u2067عنصر أول\u2069\n• \u2066item two\u2069\n1. \u2067خطوة\u2069\n');
  assert.equal(renderTerminal(''), '');
  assert.equal(renderTerminal(null), '');
  assert.throws(() => renderTerminal(5), TypeError);
  assert.ok(!renderTerminal('**bold** text').includes('*'));
});

test('terminal output keeps tables, multi-paragraph items, quotes in lists and link addresses', () => {
  assert.match(renderTerminal('| اسم | name |\n|---|---|\n| علي | Ali |\n'), /اسم │ name/);
  assert.match(renderTerminal('- فقرة أولى\n\n  فقرة ثانية\n\n- next'), /فقرة ثانية/);
  assert.match(renderTerminal('1. one\n   > quote in item'), /│ /);
  assert.match(renderTerminal('> اقتباس\n>\n> - عنصر'), /│ • /);
  assert.match(renderTerminal('[رابط](http://x.com)'), /\(http:\/\/x\.com\)/);
  assert.match(renderTerminal('1. a\n2. b'), /^1\. /);
  assert.match(renderTerminal('0. a\n1. b'), /^0\. /m);
});

test('terminal output removes control characters and bidi controls from the input', () => {
  const out = renderTerminal('hello \x1b[31mred\x1b[0m \x1b]0;pwned\x07 \u202E x \u2069 y');
  const forbidden = [0x2028, 0x206A, 0xE0041];
  assert.ok(![...out].some((ch) => { const c = ch.codePointAt(0); return (c < 32 && c !== 10) || (c >= 127 && c < 160); }), JSON.stringify(out));
  // Exactly one isolate pair per line.
  assert.equal(out.split('\u2066').length + out.split('\u2067').length - 2, 1);
  assert.equal(out.split('\u2069').length - 1, 1);
});

test('terminal table: one direction for the whole table, hidden characters removed', () => {
  const rows = renderTerminal('| Name | العمر |\n|---|---|\n| علي | 30 |\n| 7 | 8 |\n').trim().split('\n');
  assert.equal(rows.length, 3);
  // Every row gets the same isolate: the whole table has one direction.
  for (const r of rows) assert.equal(r[0], rows[0][0], JSON.stringify(r));
  assert.equal(renderTerminal('| a | b |\n|---|---|\n| x &#10; y | z |\n').trim().split('\n').length, 2);
  const hidden = renderTerminal('a' + String.fromCodePoint(0x2028) + 'b' + String.fromCodePoint(0x206A) + 'c' + String.fromCodePoint(0xE0041) + 'd');
  const forbidden = [0x2028, 0x206A, 0xE0041];
  assert.ok(![...hidden].some((ch) => forbidden.includes(ch.codePointAt(0))), JSON.stringify(hidden));
});

test('detect: majority gives the Arabic direction to an Arabic sentence that starts with an English word', () => {
  const text = 'Zoom الاجتماع اليوم الساعة 5 العصر';
  assert.equal(render(text), '<p dir="auto">' + text + '</p>\n');
  assert.equal(render(text, { detect: 'majority' }), '<p dir="rtl">' + text + '</p>\n');
  assert.match(render('- Zoom الاجتماع اليوم الساعة 5', { detect: 'majority' }), /<li dir="rtl">/);
  assert.throws(() => render('x', { detect: 'most' }), TypeError);
});

test('breaks: a single newline starts a new line in terminal output', () => {
  const pasted = '• الحليب\n• Bread\n• ٣ بيضات';
  assert.equal(renderTerminal(pasted, { breaks: true }).trim().split('\n').length, 3);
  assert.equal(renderTerminal(pasted).trim().split('\n').length, 1);
  assert.match(render('a\nb', { breaks: true }), /<span dir="ltr" style="display:block">a<\/span>/);
  assert.throws(() => render('x', ['x']), TypeError);
  assert.throws(() => render('x', { detects: 'majority' }), TypeError);
  assert.throws(() => renderTerminal('x', { break: true }), TypeError);
  assert.throws(() => renderTerminal('x', { breaks: 'yes' }), TypeError);
});

test('hybrid tie rule: a top-level quote, list or table whose text is a tie follows its first strong letter', () => {
  const o = { detect: 'majority' };
  assert.match(render('> مرحبا Hello', o), /<blockquote dir="rtl">/);
  assert.match(render('- مرحبا Hello\n- شكرا Thanks', o), /<ul dir="rtl">/);
  assert.match(render('- Hello مرحبا\n- Thanks شكرا', o), /<ul dir="ltr">/);
});

test('URL fix: a URL or e-mail does not outvote the Arabic words around it in majority mode', () => {
  assert.match(render('شوف هالرابط https://example.com/ar/page وقللي رأيك', { detect: 'majority' }), /<p dir="rtl">/);
  assert.match(render('راسلني على support@example.com أو اتصل', { detect: 'majority' }), /<p dir="rtl">/);
});

test('majority mode stays linear on long runs of brackets and quotes', () => {
  const start = Date.now();
  render('['.repeat(200000), { detect: 'majority' });
  render('"'.repeat(100000), { detect: 'majority' });
  assert.ok(Date.now() - start < 1000, 'took ' + (Date.now() - start) + ' ms');
});
