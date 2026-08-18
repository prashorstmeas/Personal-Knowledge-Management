import { Marked, type Tokens } from 'marked';

export const escapeHtml = (s: string): string =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const SAFE_SCHEMES = ['http', 'https', 'mailto', 'tel'];

const FRONTMATTER_RE = /^---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n)*/;

/**
 * Removes a leading YAML frontmatter block. The block carries OKF metadata,
 * which the note header renders as chips — it is never note prose, so it must
 * not reach the markdown renderer. Only the fence is matched here; parsing the
 * YAML itself is the server's job.
 */
export const stripFrontmatter = (content: string): string =>
  content.replace(FRONTMATTER_RE, '');

/**
 * Returns the href if it is safe to put in the document, or null if it isn't.
 * Relative and fragment URLs pass through; anything with a scheme must be on
 * the allowlist, which keeps out `javascript:` and `data:` payloads.
 */
export function safeHref(href: string): string | null {
  // Browsers ignore control characters when resolving a URL, so strip them
  // before testing the scheme — `java\nscript:` must not sneak past.
  const url = href.trim().replace(/[\u0000-\u001f\u007f]/g, '');
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(url);
  if (!scheme) return url;
  return SAFE_SCHEMES.includes(scheme[1].toLowerCase()) ? url : null;
}

interface WikiLinkToken extends Tokens.Generic {
  type: 'wikiLink';
  target: string;
  label: string;
}

/**
 * Renders note markdown to HTML.
 *
 * Note content is treated as untrusted: raw HTML is escaped rather than passed
 * through, and unsafe URL schemes are dropped, because the result is injected
 * with dangerouslySetInnerHTML.
 */
export function renderMarkdown(content: string, existingIds: Set<string>): string {
  const marked = new Marked({
    gfm: true,
    breaks: true,
    extensions: [
      {
        name: 'wikiLink',
        level: 'inline',
        start(src: string) {
          const i = src.indexOf('[[');
          return i < 0 ? undefined : i;
        },
        tokenizer(src: string) {
          const m = /^\[\[([^\][|#]+)(?:#[^\][|]*)?(?:\|([^\][]+))?\]\]/.exec(src);
          if (!m) return undefined;
          return {
            type: 'wikiLink',
            raw: m[0],
            target: m[1].trim(),
            label: (m[2] ?? m[1]).trim(),
          };
        },
        renderer(token: Tokens.Generic) {
          const { target, label } = token as WikiLinkToken;
          const missing = !existingIds.has(target.toLowerCase());
          return `<a href="#" class="wikilink${missing ? ' missing' : ''}" data-target="${escapeHtml(
            target,
          )}">${escapeHtml(label)}</a>`;
        },
      },
    ],
    renderer: {
      // Escape embedded HTML instead of emitting it.
      html(token: Tokens.HTML | Tokens.Tag) {
        return escapeHtml(token.raw);
      },
      link(token: Tokens.Link) {
        const href = safeHref(token.href);
        const text = this.parser.parseInline(token.tokens);
        if (href === null) return text;
        const title = token.title ? ` title="${escapeHtml(token.title)}"` : '';
        return `<a href="${escapeHtml(href)}"${title} rel="noopener noreferrer" target="_blank">${text}</a>`;
      },
      image(token: Tokens.Image) {
        const href = safeHref(token.href);
        if (href === null) return escapeHtml(token.text);
        const title = token.title ? ` title="${escapeHtml(token.title)}"` : '';
        return `<img src="${escapeHtml(href)}" alt="${escapeHtml(token.text)}"${title} />`;
      },
    },
  });
  return marked.parse(stripFrontmatter(content), { async: false });
}
