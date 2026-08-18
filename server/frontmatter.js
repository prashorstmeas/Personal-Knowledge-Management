import YAML from 'yaml';

/**
 * YAML frontmatter, as used by the Open Knowledge Format (OKF v0.2) and by
 * every markdown vault that predates it.
 *
 * Parsing is deliberately forgiving: OKF requires consumers to accept
 * documents with missing, unknown or malformed metadata rather than reject
 * them, so a bad block is reported but never throws.
 */

// Consumes the closing fence and the blank lines after it, so the body starts
// at real content.
const FENCE_RE = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n)*/;

/**
 * Splits `content` into its frontmatter and the markdown body.
 *
 * Returns `data: null` when there is no frontmatter block, and additionally an
 * `error` when there is one but it does not parse. The body is always the
 * markdown after the block, so a broken block never leaks into the rendered note.
 */
export function splitFrontmatter(content) {
  const m = FENCE_RE.exec(content);
  if (!m) return { data: null, body: content, error: null };

  const body = content.slice(m[0].length);
  try {
    const data = YAML.parse(m[1]);
    if (data === null || data === undefined) return { data: {}, body, error: null };
    if (typeof data !== 'object' || Array.isArray(data)) {
      return { data: null, body, error: 'frontmatter must be a mapping' };
    }
    return { data, body, error: null };
  } catch (e) {
    return { data: null, body, error: e.message.split('\n')[0] };
  }
}

/** The markdown body, with any frontmatter removed. */
export const stripFrontmatter = (content) => splitFrontmatter(content).body;

/** Renders `data` and `body` back into a single document. */
export function joinFrontmatter(data, body) {
  if (!data || Object.keys(data).length === 0) return body;
  const yaml = YAML.stringify(data, { lineWidth: 0 }).trimEnd();
  return `---\n${yaml}\n---\n\n${body.replace(/^\n+/, '')}`;
}
