import MarkdownIt from 'markdown-it';
import { firstStrong } from './bidi.js';

// Terminal output: plain text, one line per block, with each line wrapped in a Unicode isolate
// (RLI for right-to-left, LRI for left-to-right) so terminals that run the bidi algorithm show
// the line in the right direction. Terminals without bidi support show the text as it is.
// Markdown syntax is removed; code is kept as-is and never wrapped.

const RLI = '⁧';
const LRI = '⁦';
const PDI = '⁩';

const md = new MarkdownIt();

function isolate(text, dir) {
  if (dir === 'rtl') return `${RLI}${text}${PDI}`;
  if (dir === 'ltr') return `${LRI}${text}${PDI}`;
  return text; // no strong letter: leave it to the terminal
}

function inlineText(token) {
  if (!token || token.type !== 'inline') return '';
  return token.children
    .map((c) => (c.type === 'code_inline' ? c.content : c.type === 'softbreak' || c.type === 'hardbreak' ? ' ' : c.content ?? ''))
    .join('')
    .trim();
}

/**
 * Render Markdown as plain terminal text. Each block becomes one or more lines with the right
 * isolate around its text. Lists get bullets or numbers, quotes get a bar, code blocks are indented.
 */
export function renderTerminal(markdown) {
  if (markdown == null) return '';
  if (typeof markdown !== 'string') throw new TypeError('renderTerminal(markdown): expected a string');
  const tokens = md.parse(markdown, {});
  const out = [];
  const quote = [];
  const listStack = []; // { type, n } per open list
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === 'heading_open' || (t.type === 'paragraph_open' && listStack.length === 0)) {
      // Paragraphs inside list items are written by their list_item_open token instead.
      const text = inlineText(tokens[i + 1]);
      const prefix = quote.length ? '│ ' : '';
      if (text) out.push(prefix + isolate(text, firstStrong(text)));
    } else if (t.type === 'bullet_list_open' || t.type === 'ordered_list_open') {
      listStack.push({ ordered: t.type === 'ordered_list_open', n: Number(t.attrGet?.('start') ?? 1) || 1 });
    } else if (t.type === 'bullet_list_close' || t.type === 'ordered_list_close') {
      listStack.pop();
    } else if (t.type === 'list_item_open') {
      const top = listStack[listStack.length - 1];
      const marker = top.ordered ? `${top.n++}. ` : '• ';
      const indent = '  '.repeat(Math.max(0, listStack.length - 1));
      // Tight and loose items both hold their text in the first paragraph (or inline) of the item.
      const item = tokens[i + 1]?.type === 'paragraph_open' ? inlineText(tokens[i + 2]) : inlineText(tokens[i + 1]);
      if (item) out.push(indent + marker + isolate(item, firstStrong(item)));
    } else if (t.type === 'blockquote_open') {
      quote.push(true);
    } else if (t.type === 'blockquote_close') {
      quote.pop();
    } else if (t.type === 'fence' || t.type === 'code_block') {
      for (const line of t.content.replace(/\n$/, '').split('\n')) out.push(`    ${line}`);
    } else if (t.type === 'hr') {
      out.push('────────');
    }
  }
  return out.join('\n') + (out.length ? '\n' : '');
}
