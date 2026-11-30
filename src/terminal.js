import MarkdownIt from 'markdown-it';
import { firstStrong } from './bidi.js';

// Terminal output: plain text, one line per block of content, with each line's text wrapped in a
// Unicode isolate (RLI for right-to-left, LRI for left-to-right) so terminals that run the bidi
// algorithm show the line in the right direction. Terminals without bidi support show the text in
// logical order. Markdown syntax is removed. Control characters (escape sequences, bells) and bidi
// embedding or isolate controls from the input are removed, since the text usually comes from a
// model and must not drive the user's terminal.

const RLI = '⁧';
const LRI = '⁦';
const PDI = '⁩';

const md = new MarkdownIt();

// C0 and C1 control characters, except tab and newline (handled separately).
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;
// Bidi embeddings, overrides and isolates from the input (LRM, RLM and ALM are kept: they are marks).
const BIDI_CONTROL = /[‪-‮⁦-⁩]/g;

function clean(text) {
  return text.replace(BIDI_CONTROL, '').replace(CONTROL, '').replace(/\t/g, '    ');
}

function isolate(line) {
  const dir = firstStrong(line);
  if (dir === 'rtl') return `${RLI}${line}${PDI}`;
  if (dir === 'ltr') return `${LRI}${line}${PDI}`;
  return line; // no strong letter: leave it to the terminal
}

// Text of an inline token. Links show their address after the text when they differ.
function inlineText(token) {
  if (!token || token.type !== 'inline') return '';
  let out = '';
  const links = [];
  for (const c of token.children) {
    if (c.type === 'link_open') links.push({ href: c.attrGet('href') ?? '', start: out.length });
    else if (c.type === 'link_close') {
      const link = links.pop();
      const text = out.slice(link.start);
      if (link.href && link.href !== text) out += ` (${clean(link.href)})`;
    } else if (c.type === 'code_inline') out += clean(c.content);
    else if (c.type === 'softbreak') out += ' ';
    else if (c.type === 'hardbreak') out += '\n';
    else if (c.content) out += clean(c.content);
  }
  return out.trim();
}

function findClose(tokens, i) {
  const open = tokens[i].type;
  const close = open.replace('_open', '_close');
  let depth = 0;
  for (let j = i; j < tokens.length; j++) {
    if (tokens[j].type === open) depth++;
    else if (tokens[j].type === close && --depth === 0) return j;
  }
  return tokens.length - 1;
}

// Render tokens[start..end) into an array of content lines (no quote bars or list indents: the
// caller adds those, so nesting composes).
function renderRange(tokens, start, end) {
  const out = [];
  let i = start;
  while (i < end) {
    const t = tokens[i];
    if (t.type === 'heading_open' || t.type === 'paragraph_open') {
      for (const line of inlineText(tokens[i + 1]).split('\n')) if (line) out.push(isolate(line));
      i += 3;
    } else if (t.type === 'bullet_list_open' || t.type === 'ordered_list_open') {
      const close = findClose(tokens, i);
      out.push(...renderList(tokens, i, close));
      i = close + 1;
    } else if (t.type === 'blockquote_open') {
      const close = findClose(tokens, i);
      for (const line of renderRange(tokens, i + 1, close)) out.push(line ? `│ ${line}` : '│');
      i = close + 1;
    } else if (t.type === 'table_open') {
      const close = findClose(tokens, i);
      for (let j = i; j < close; j++) {
        if (tokens[j].type !== 'tr_open') continue;
        const cells = [];
        for (let k = j + 1; tokens[k].type !== 'tr_close'; k++) {
          if (tokens[k].type === 'inline') cells.push(inlineText(tokens[k]));
        }
        const row = cells.join(' │ ');
        if (row) out.push(isolate(row));
      }
      i = close + 1;
    } else if (t.type === 'fence' || t.type === 'code_block') {
      for (const line of t.content.replace(/\n$/, '').split('\n')) out.push(`    ${clean(line)}`);
      i++;
    } else if (t.type === 'hr') {
      out.push('────────');
      i++;
    } else {
      i++;
    }
  }
  return out;
}

function renderList(tokens, start, end) {
  const ordered = tokens[start].type === 'ordered_list_open';
  // markdown-it sets a start attribute only when it is not 1, so a missing attribute means 1.
  const raw = tokens[start].attrGet('start');
  const first = raw == null ? 1 : Number(raw);
  let n = ordered && Number.isFinite(first) ? first : 1;
  const out = [];
  let i = start + 1;
  while (i < end) {
    if (tokens[i].type !== 'list_item_open') { i++; continue; }
    const close = findClose(tokens, i);
    const marker = ordered ? `${n++}. ` : '• ';
    const body = renderRange(tokens, i + 1, close);
    const pad = ' '.repeat(marker.length);
    if (body.length === 0) out.push(marker.trimEnd());
    body.forEach((line, k) => out.push(k === 0 ? marker + line : (line ? pad + line : '')));
    i = close + 1;
  }
  return out;
}

/**
 * Render Markdown as plain terminal text: one line per block of content, lists with bullets or
 * numbers, quotes with a bar, code indented, tables as rows with cells joined by " │ ".
 * @param {string|null|undefined} markdown  null or undefined renders as ''.
 */
export function renderTerminal(markdown) {
  if (markdown == null) return '';
  if (typeof markdown !== 'string') throw new TypeError('renderTerminal(markdown): expected a string');
  const tokens = md.parse(markdown, {});
  const lines = renderRange(tokens, 0, tokens.length);
  return lines.length ? lines.join('\n') + '\n' : '';
}
