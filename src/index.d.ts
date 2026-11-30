export interface RenderOptions {
  /** Direction for top-level blocks that have no strong letter of their own. Default: 'auto'. */
  dir?: 'auto' | 'rtl' | 'ltr';
  /** Show images (true, default) or only their alt text (false). Use false for untrusted output. */
  images?: boolean;
  /** How a block's direction is chosen: the first strong letter (default) or the majority of words. */
  detect?: 'first' | 'majority';
  /** A single newline starts a new line (for pasted chat text). Default: false. */
  breaks?: boolean;
}

export type TerminalOptions = Pick<RenderOptions, 'detect' | 'breaks'>;

/** Render Markdown to HTML with a dir attribute on every block. null or undefined gives ''. */
export function render(markdown: string | null | undefined, options?: RenderOptions | null): string;

/** Render Markdown as plain terminal text, one line per block, with bidi isolates. */
export function renderTerminal(markdown: string | null | undefined, options?: TerminalOptions | null): string;
