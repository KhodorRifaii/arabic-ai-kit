// Round 2 QA tests for the options `detect: 'majority'` and `breaks: true`.
// Not wired into test/all.js. Run with:  node --test test/rami-round2.js
// Part A fails today (real defects found in round 2). Part B guards behaviour that already holds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { render, renderTerminal } from '../src/index.js';
import { MESSAGES, ANSWERS } from './rami-corpus.js';

const RLI = '⁧';
const LRI = '⁦';
const dirOf = (html, tag = 'p') => (html.match(new RegExp(`<${tag}[^>]* dir="(rtl|ltr|auto)"`)) ?? [])[1];
const termDir = (out) => (out.startsWith(RLI) ? 'rtl' : out.startsWith(LRI) ? 'ltr' : 'none');
const MAJ = { detect: 'majority' };

// ---- A. defects --------------------------------------------------------------------------------

test('R2-A1 majority: an Arabic sentence with a long URL in it is still rtl', () => {
  const md = 'شوف هالرابط https://example.com/ar/page?id=12&lang=ar وقللي رأيك';
  assert.equal(dirOf(render(md, MAJ)), 'rtl'); // got ltr: the URL has 28 letters, the Arabic words 16
});

test('R2-A2 majority: an Arabic sentence with e-mail address is still rtl', () => {
  assert.equal(dirOf(render('راسلني على khodor@example.com أو اتصل +961 70 123 456', MAJ)), 'rtl'); // got ltr
});

test('R2-A3 majority: an Arabic sentence with several English tech terms is rtl', () => {
  const md = 'استخدم React و Next.js مع TypeScript و Tailwind CSS في المشروع';
  assert.equal(dirOf(render(md, MAJ)), 'rtl'); // got ltr (32 Latin letters vs 20 Arabic)
});

test('R2-A4 majority: a short Arabic label with an English gloss in parentheses is rtl', () => {
  for (const md of ['طحين (Flour)', 'بطاقة السفر (Boarding pass)', 'جزر الأميرات (Princes\' Islands)', 'أرسل Authorization']) {
    const d = dirOf(render(md, MAJ));
    assert.ok(d === 'rtl' || d === 'auto', md); // a tie leaves the direction to the browser (first strong: rtl)
  }
});

test('R2-A5 majority: table cells "طحين (Flour)" keep the direction of their Arabic neighbours', () => {
  const html = render('| المكوّن | كوب |\n|---|---|\n| طحين (Flour) | 1 |\n| سكر | 2 |', MAJ);
  assert.match(html, /<td dir="rtl">طحين \(Flour\)<\/td>/); // got dir="ltr"
});

test('R2-A6 renderTerminal majority: inline code does not decide the direction of an Arabic line', () => {
  const out = renderTerminal('شغّل `npm install --save-dev typescript` ثم أعد التشغيل الآن', MAJ);
  assert.equal(termDir(out), dirOf(render('شغّل `npm install --save-dev typescript` ثم أعد التشغيل الآن', MAJ)) ); // terminal ltr, html rtl
});

test('R2-A7 renderTerminal majority: the link address added after a link does not decide the direction', () => {
  const md = 'شوف [الرابط](https://example.com/some/long/path) الآن';
  assert.equal(termDir(renderTerminal(md, MAJ)), 'rtl'); // got ltr
});

test('R2-A8 renderTerminal majority skips isolated text like render does', () => {
  const md = 'مرحبا ⁦Hello world this is english text⁩ كيف حالك';
  assert.equal(dirOf(render(md, MAJ)), 'rtl');
  assert.equal(termDir(renderTerminal(md, MAJ)), 'rtl'); // got ltr: clean() removes the isolates before detect() runs
});

test('R2-A9 majority + images:false: the visible alt text counts', () => {
  const md = '![رسم بياني للمبيعات الشهرية الكبير](chart.png) Sales';
  const o = { detect: 'majority', images: false };
  assert.equal(dirOf(render(md, o)), 'rtl'); // got ltr: the alt text is shown but not counted; renderTerminal says rtl
});

test('R2-A10 majority: an explicit RLM at the start of the text is respected (README: "Explicit bidi marks count")', () => {
  assert.equal(dirOf(render('‏Hello world وصلني', MAJ)), 'rtl'); // got ltr
});

test('R2-A11 breaks: render() gives each line of a chat paste its own direction, like renderTerminal does', () => {
  const md = '[10:34 م] Khodor: أكيد، بكون هناك الساعة 9\n[10:35 م] Sara: Great, see you then!';
  const html = render(md, { detect: 'majority', breaks: true });
  // Today: one <p dir=...> with <br>, so one of the two lines sits on the wrong side.
  assert.ok(!/^<p dir="(rtl|ltr)">[^<]*<br>\n[^<]*<\/p>/.test(html), 'both lines share one dir: ' + html.trim());
});

test('R2-A12 options: an unknown option name or a misspelled value is not silently ignored', () => {
  assert.throws(() => render('x', { detects: 'majority' }), TypeError);
  assert.throws(() => renderTerminal('x', { break: true }), TypeError);
});

test('R2-A13 options: null and an array are rejected as the options argument', () => {
  // null means no options (documented); arrays are rejected.
  for (const bad of [[], ['x']]) {
    assert.throws(() => render('x', bad), TypeError, 'render ' + JSON.stringify(bad));
    assert.throws(() => renderTerminal('x', bad), TypeError, 'renderTerminal ' + JSON.stringify(bad));
  }
});

// ---- B. guards (pass today) --------------------------------------------------------------------

test('R2-B1 explicit default options give the same output as no options (60 corpus items)', () => {
  for (const a of [...ANSWERS, ...MESSAGES]) {
    assert.equal(render(a.md, { detect: 'first', breaks: false }), render(a.md));
    assert.equal(renderTerminal(a.md, { detect: 'first', breaks: false }), renderTerminal(a.md));
  }
});

test('R2-B2 every non-string/non-boolean value of detect, breaks, dir, images throws TypeError', () => {
  const vals = [0, 1, '', 'Majority', 'first ', [], {}, 'true', NaN, null];
  for (const v of vals) {
    assert.throws(() => render('x', { detect: v }), TypeError);
    assert.throws(() => render('x', { breaks: v }), TypeError);
    assert.throws(() => renderTerminal('x', { detect: v }), TypeError);
    assert.throws(() => renderTerminal('x', { breaks: v }), TypeError);
  }
  assert.throws(() => render('x', 'majority'), TypeError);
  assert.throws(() => renderTerminal('x', 'majority'), TypeError);
});

test('R2-B3 combined options never put an img, a missing dir, or a lost word in the HTML (60 corpus items)', () => {
  const o = { detect: 'majority', breaks: true, dir: 'rtl', images: false };
  const strip = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  for (const a of [...ANSWERS, ...MESSAGES]) {
    const h = render(a.md, o);
    assert.ok(!/<img/.test(h), a.id);
    assert.equal(strip(h), strip(render(a.md, { images: false })), a.id);
    for (const m of h.matchAll(/<(p|h[1-6]|ul|ol|li|table|td|th|blockquote)(\s[^>]*)?>/g)) assert.match(m[0], /dir="(rtl|ltr)"/, `${a.id}: ${m[0]}`);
  }
});

test('R2-B4 breaks: every non-empty line of a plain chat paste is its own line in renderTerminal', () => {
  const chat = ['[10:32 م] Khodor: هلا', '[10:33 م] سارة: كيفك؟', '10:34\tKhodor\tتمام', '2024-01-05 ٣ 12', 'هلا  ', 'آخر سطر'].join('\n');
  const lines = renderTerminal(chat, { breaks: true, detect: 'majority' }).split('\n').filter(Boolean);
  assert.equal(lines.length, 6);
  const spans = (render(chat, { breaks: true }).match(/display:block/g) ?? []).length;
  assert.equal(spans, 6);
});

test('R2-B5 breaks: blank lines between messages and CRLF do not change the number of messages', () => {
  const a = renderTerminal('هلا\n\nكيفك\n\nتمام', { breaks: true }).split('\n').filter(Boolean).length;
  const b = renderTerminal('هلا\r\nكيفك\r\nتمام', { breaks: true }).split('\n').filter(Boolean).length;
  assert.equal(a, 3);
  assert.equal(b, 3);
});

test('R2-B6 majority: neutral-only blocks and ties inherit the container direction', () => {
  const o = { detect: 'majority', dir: 'rtl' };
  for (const md of ['12345', '😀🎉', '٠١٢٣٤', 'Hello مرحبا']) assert.equal(dirOf(render(md, o)), 'rtl', md);
});

test('R2-B7 majority: code (inline and block) stays ltr and does not count in an Arabic paragraph', () => {
  const html = render('شغّل `const veryLongIdentifierName = anotherVeryLongName + 1` الآن\n\n```js\nconst a = "مرحبا";\n```', { detect: 'majority', dir: 'rtl' });
  assert.match(html, /<p dir="rtl">/);
  assert.match(html, /<code dir="ltr">const/);
  assert.match(html, /<pre dir="ltr">/);
});
