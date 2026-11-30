import MarkdownIt from 'markdown-it';
import { firstStrong, majorityStrong, detector } from './bidi.js';
import { readOptions } from './options.js';

// Elements that get dir="auto": the browser picks the direction from the first strong
// character of each one. If the element has no strong character of its own, it takes the
// direction of the enclosing container instead (see bidiPlugin).
const AUTO = new Set(['paragraph_open', 'heading_open', 'th_open', 'td_open']);

// Containers need a fixed direction. dir="auto" skips every descendant that has its own dir,
// and every p, td and th does (and every li in a list), so an auto container, or a list item
// whose text sits in a paragraph (loose list), would always fall back to ltr.
const CONTAINERS = new Set([
  'bullet_list_open', 'ordered_list_open', 'blockquote_open', 'table_open', 'list_item_open',
]);
const LIST_OPEN = new Set(['bullet_list_open', 'ordered_list_open']);

const { escapeHtml } = new MarkdownIt().utils;
const esc = (s) => escapeHtml(s);

// Direction from the block's own text (not from nested blocks): 'rtl', 'ltr' or 'none'.
// For a list item, nested lists are skipped, so an item only counts its own text.
// Code is skipped because it is always ltr and does not decide the direction.
function ownDir(tokens, start, detect, altText = false) {
  const open = tokens[start];
  const closeType = open.type.replace('_open', '_close');
  const texts = [];
  for (let i = start + 1; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === closeType && t.level === open.level) break;
    if (open.type === 'list_item_open' && LIST_OPEN.has(t.type)) {
      const nestedClose = t.type.replace('_open', '_close');
      while (!(tokens[i].type === nestedClose && tokens[i].level === t.level)) i++;
      continue;
    }
    if (t.type !== 'inline') continue;
    let auto = false;
    for (const c of t.children) {
      if (c.type === 'link_open') auto = c.markup === 'autolink';
      else if (c.type === 'link_close') auto = false;
      else if (auto && detect === majorityStrong) continue;
      else if (c.type === 'text' || (altText && c.type === 'image')) texts.push(c.content);
    }
  }
  // First-strong looks at the text in order and stops at the first strong letter. Majority
  // counts letters over the whole block.
  if (detect === majorityStrong) return majorityStrong(texts.join(' '));
  for (const text of texts) {
    const d = detect(text);
    if (d !== 'none') return d;
  }
  return 'none';
}

function bidiPlugin(md, base = 'auto', detect = firstStrong, altText = false, lineDirs = false) {
  md.core.ruler.push('bidi_dir', (state) => {
    const tokens = state.tokens;
    // Direction of each open container, innermost last. A block with no strong text of its
    // own inherits the innermost container's direction, so neutral content such as "12",
    // an emoji or "٣٠٪" in an RTL table or list is laid out with its siblings.
    const stack = [];
    const inherited = () => {
      return stack.length ? stack[stack.length - 1] : base;
    };

    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (lineDirs && t.type === 'inline' && t.children.some((c) => c.type === 'softbreak' || c.type === 'hardbreak')) {
        // breaks: true -> each line is its own block-level span with its own direction
        const Tok = t.children[0].constructor;
        const out = []; let seg = [];
        const flush = () => {
          const d = detect(seg.filter((c) => c.type === 'text').map((c) => c.content).join(' '));
          const open = new Tok('html_inline', '', 0); open.content = `<span dir="${d === 'none' ? inherited() : d}" style="display:block">`;
          const close = new Tok('html_inline', '', 0); close.content = '</span>';
          out.push(open, ...seg, close); seg = [];
        };
        for (const c of t.children) { if (c.type === 'softbreak' || c.type === 'hardbreak') flush(); else seg.push(c); }
        flush();
        t.children = out;
      }
      if (CONTAINERS.has(t.type)) {
        const own = ownDir(tokens, i, detect, altText);
        let d = own;
        if (d === 'none') {
          d = inherited();
          // top level: 'auto' on a container falls back to ltr, so use the first strong letter
          if (d === 'auto') { const f = ownDir(tokens, i, firstStrong, altText); if (f !== 'none') d = f; }
        }
        t.attrSet('dir', d);
        stack.push(d);
      } else if (t.nesting === -1 && CONTAINERS.has(t.type.replace('_close', '_open'))) {
        stack.pop();
      } else if (AUTO.has(t.type)) {
        const own = ownDir(tokens, i, detect, altText);
        // Majority mode sets the direction explicitly; first-strong leaves it to the browser (auto).
        if (own === 'none') t.attrSet('dir', inherited());
        else t.attrSet('dir', detect === majorityStrong ? own : 'auto');
      }
    }
  });

  // Code is always left to right, whatever surrounds it.
  const fence = (tokens, i) => {
    const t = tokens[i];
    const lang = t.type === 'fence' ? t.info.trim().split(/\s+/)[0] : '';
    const cls = lang ? ` class="language-${esc(lang)}"` : '';
    return `<pre dir="ltr"><code dir="ltr"${cls}>${esc(t.content)}</code></pre>\n`;
  };
  md.renderer.rules.fence = fence;
  md.renderer.rules.code_block = fence;
  md.renderer.rules.code_inline = (tokens, i) =>
    `<code dir="ltr">${esc(tokens[i].content)}</code>`;
}

// One renderer per option combination, built once.
const renderers = new Map();
function rendererFor(images, base, detectName, breaks) {
  const key = `${images ? 1 : 0}:${base}:${detectName}:${breaks ? 1 : 0}`;
  if (!renderers.has(key)) {
    const md = new MarkdownIt({ breaks }).use((m) => bidiPlugin(m, base, detector(detectName), !images, breaks));
    // With images off, the image syntax is still parsed and only the output changes: the alt
    // text is shown as plain text. (Disabling the image rule would leave a stray "!" and a live link.)
    if (!images) md.renderer.rules.image = (tokens, i) => esc(tokens[i].content);
    renderers.set(key, md);
  }
  return renderers.get(key);
}

/**
 * Render Markdown to HTML with dir attributes on every block.
 * Raw HTML in the input is escaped (markdown-it html:false), and there is no sanitiser.
 * @param {string|null|undefined} markdown  null or undefined renders as ''.
 * @param {{images?: boolean, dir?: 'auto'|'rtl'|'ltr'}} [options]
 *   images: false shows image alt text instead of <img>.
 *   dir: direction for top-level blocks that have no strong letter of their own (default 'auto').
 */
export function render(markdown, options) {
  const { images = true, dir = 'auto', detect = 'first', breaks = false } = readOptions(options, 'render', ['images', 'dir', 'detect', 'breaks']);
  if (typeof images !== 'boolean') throw new TypeError('render(markdown, { images }): images must be a boolean');
  if (!['auto', 'rtl', 'ltr'].includes(dir)) throw new TypeError("render(markdown, { dir }): dir must be 'auto', 'rtl' or 'ltr'");
  if (!['first', 'majority'].includes(detect)) throw new TypeError("render(markdown, { detect }): detect must be 'first' or 'majority'");
  if (typeof breaks !== 'boolean') throw new TypeError('render(markdown, { breaks }): breaks must be a boolean');
  if (markdown == null) return '';
  if (typeof markdown !== 'string') throw new TypeError('render(markdown): expected a string');
  return rendererFor(images, dir, detect, breaks).render(markdown);
}
export { renderTerminal } from './terminal.js';
