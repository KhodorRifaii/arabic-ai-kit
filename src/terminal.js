import MarkdownIt from 'markdown-it';
import { firstStrong, detector } from './bidi.js';
import { readOptions } from './options.js';

// Terminal output: plain text, one line per block of content, with each line's text wrapped in a
// Unicode isolate (RLI for right-to-left, LRI for left-to-right) so terminals that run the bidi
// algorithm show the line in the right direction. Terminals without bidi support show the text in
// logical order. Markdown syntax is removed. Control characters (escape sequences, bells), bidi
// embedding and isolate controls, line and paragraph separators and invisible tag characters are
// removed from the input, since the text usually comes from a model and must not drive the user's
// terminal or hide text.

const RLI = '⁧';
const LRI = '⁦';
const PDI = '⁩';

const parsers = { plain: new MarkdownIt(), breaks: new MarkdownIt({ breaks: true }) };

// Characters removed from the input, as code point ranges (written as numbers so the source stays
// plain ASCII): C0 and C1 controls except tab (turned into spaces); bidi embeddings, overrides and
// isolates; line and paragraph separators; deprecated formatting characters; invisible tag
// characters. LRM, RLM and ALM are kept: they are marks.
const REMOVED = [
  [0x00, 0x08], [0x0b, 0x0c], [0x0e, 0x1f], [0x7f, 0x9f],
  [0x202a, 0x202e], [0x2066, 0x2069], [0x2028, 0x2029], [0x206a, 0x206f], [0xe0000, 0xe007f],
];

function clean(text, keepIsolates = false) {
  let out = '';
  for (const ch of text) {
    const c = ch.codePointAt(0);
    if (c === 0x09) out += '    ';
    else if ((keepIsolates && c >= 0x2066 && c <= 0x2069) || !REMOVED.some(([lo, hi]) => c >= lo && c <= hi)) out += ch;
  }
  return out;
}

function isolate(line, detect = firstStrong, basis = line) {
  const dir = detect(basis);
  if (dir === 'rtl') return `${RLI}${line}${PDI}`;
  if (dir === 'ltr') return `${LRI}${line}${PDI}`;
  return line; // no strong letter: leave it to the terminal
}

// Text of an inline token. Links show their address after the text when they differ.
function inlineText(token) {
  if (!token || token.type !== 'inline') return '';
  // Pieces go into an array and are joined once: slicing a growing string is quadratic.
  const parts = [];
  const dparts = []; // same pieces, with code and link addresses blanked: only these decide direction
  const links = [];
  for (const c of token.children) {
    if (c.type === 'link_open') links.push({ href: c.attrGet('href') ?? '', start: parts.length });
    else if (c.type === 'link_close') {
      const link = links.pop();
      const text = parts.slice(link.start).join('');
      if (link.href && link.href !== text) { parts.push(` (${clean(link.href)})`); dparts.push(' '); }
    } else if (c.type === 'code_inline') { parts.push(clean(c.content)); dparts.push(' '); }
    else if (c.type === 'softbreak') { parts.push(' '); dparts.push(' '); }
    else if (c.type === 'hardbreak') { parts.push('\n'); dparts.push('\n'); }
    else if (c.content) { parts.push(clean(c.content)); dparts.push(clean(c.content, true)); }
  }
  inlineText.dir = dparts.join('').trim();
  return parts.join('').trim();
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

// Render tokens[start..end) into an array of content lines. The caller adds quote bars and list
// indents, so nested blocks compose.
function renderRange(tokens, start, end, detect = firstStrong) {
  const out = [];
  let i = start;
  while (i < end) {
    const t = tokens[i];
    if (t.type === 'heading_open' || t.type === 'paragraph_open') {
      const shown = inlineText(tokens[i + 1]).split('\n');
      const basis = inlineText.dir.split('\n');
      shown.forEach((line, k) => { if (line) out.push(isolate(line, detect, basis[k] ?? line)); });
      i += 3;
    } else if (t.type === 'bullet_list_open' || t.type === 'ordered_list_open') {
      const close = findClose(tokens, i);
      for (const line of renderList(tokens, i, close, detect)) out.push(line);
      i = close + 1;
    } else if (t.type === 'blockquote_open') {
      const close = findClose(tokens, i);
      for (const line of renderRange(tokens, i + 1, close, detect)) out.push(line ? `│ ${line}` : '│');
      i = close + 1;
    } else if (t.type === 'table_open') {
      const close = findClose(tokens, i);
      // One direction for the whole table, from all its text, so the column order is the same on
      // every row. Newlines inside a cell become spaces so each row stays one line.
      const rows = [];
      for (let j = i; j < close; j++) {
        if (tokens[j].type !== 'tr_open') continue;
        const cells = [];
        for (let k = j + 1; tokens[k].type !== 'tr_close'; k++) {
          if (tokens[k].type === 'inline') cells.push(inlineText(tokens[k]).replace(/\n/g, ' '));
        }
        rows.push(cells.join(' │ '));
      }
      const tableDir = detect(rows.join(' '));
      for (const row of rows) {
        if (!row) continue;
        out.push(tableDir === 'rtl' ? `${RLI}${row}${PDI}` : tableDir === 'ltr' ? `${LRI}${row}${PDI}` : row);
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

function renderList(tokens, start, end, detect = firstStrong) {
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
    const body = renderRange(tokens, i + 1, close, detect);
    const pad = ' '.repeat(marker.length);
    if (body.length === 0) out.push(marker.trimEnd());
    body.forEach((line, k) => out.push(k === 0 ? marker + line : (line ? pad + line : '')));
    i = close + 1;
  }
  return out;
}

/**
 * Render Markdown as plain terminal text: one line per block of content, lists with bullets or
 * numbers, quotes with a bar, code indented, tables as rows with cells joined by " | ".
 * @param {string|null|undefined} markdown  null or undefined renders as ''.
 * @param {{detect?: 'first'|'majority', breaks?: boolean}} [options]
 *   detect: how the direction of a line is chosen (see render). breaks: a single newline inside a
 *   paragraph starts a new line (for pasted chat or WhatsApp text).
 */
export function renderTerminal(markdown, options) {
  const { detect = 'first', breaks = false } = readOptions(options, 'renderTerminal', ['detect', 'breaks']);
  if (!['first', 'majority'].includes(detect)) throw new TypeError("renderTerminal(markdown, { detect }): detect must be 'first' or 'majority'");
  if (typeof breaks !== 'boolean') throw new TypeError('renderTerminal(markdown, { breaks }): breaks must be a boolean');
  if (markdown == null) return '';
  if (typeof markdown !== 'string') throw new TypeError('renderTerminal(markdown): expected a string');
  const tokens = (breaks ? parsers.breaks : parsers.plain).parse(markdown, {});
  // With breaks, a single newline inside a paragraph is a line break, not a space.
  if (breaks) for (const t of tokens) if (t.type === 'inline') for (const c of t.children) if (c.type === 'softbreak') c.type = 'hardbreak';
  const lines = renderRange(tokens, 0, tokens.length, detector(detect));
  return lines.length ? lines.join('\n') + '\n' : '';
}
