// Input handling: nullish, wrong types, CRLF, very long lines.
import test from 'node:test';
import assert from 'node:assert/strict';
import { render } from '../src/index.js';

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
