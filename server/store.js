import fs from 'node:fs/promises';
import path from 'node:path';
import { splitFrontmatter } from './frontmatter.js';

/**
 * The vault directory. Read from the environment on each call rather than
 * captured at import time, so tests (and embedders) can point at another vault.
 */
export function notesDir() {
  return process.env.NOTES_DIR
    ? path.resolve(process.env.NOTES_DIR)
    : path.join(process.cwd(), 'notes');
}

// Matches [[Target]], [[Target|label]], [[Target#heading]] and captures each part
// separately so links can be rewritten without losing the heading or label.
const LINK_RE = /\[\[([^\][|#]+)(#[^\][|]*)?(\|[^\][]*)?\]\]/g;

const eq = (a, b) => a.toLowerCase() === b.toLowerCase();

export async function ensureDir() {
  await fs.mkdir(notesDir(), { recursive: true });
}

export function sanitizeTitle(title) {
  const clean = title.replace(/[/\\:*?"<>|[\]#^]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) throw Object.assign(new Error('Title is empty or has no valid characters'), { status: 400 });
  return clean;
}

function fileFor(id) {
  if (typeof id !== 'string' || id.includes('\0')) {
    throw Object.assign(new Error('Invalid note id'), { status: 400 });
  }
  const dir = notesDir();
  const p = path.join(dir, `${id}.md`);
  if (path.dirname(p) !== dir) {
    throw Object.assign(new Error('Invalid note id'), { status: 400 });
  }
  return p;
}

export async function listNotes() {
  const dir = notesDir();
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const notes = await Promise.all(
    entries
      .filter((e) => e.isFile() && e.name.endsWith('.md'))
      .map(async (e) => {
        const st = await fs.stat(path.join(dir, e.name));
        const id = e.name.slice(0, -3);
        return { id, title: id, mtime: st.mtimeMs };
      }),
  );
  notes.sort((a, b) => b.mtime - a.mtime);
  return notes;
}

/**
 * Every note, newest first, with its raw content split into OKF frontmatter
 * (`data`) and markdown `body`. One directory scan, one read per note.
 */
export async function loadAll() {
  const notes = await listNotes();
  return Promise.all(
    notes.map(async (n) => {
      const content = await readNote(n.id);
      return { ...n, content, ...splitFrontmatter(content) };
    }),
  );
}

export async function exists(id) {
  try {
    await fs.stat(fileFor(id));
    return true;
  } catch {
    return false;
  }
}

/** Case-insensitive lookup: returns the real id or null. */
export async function resolveId(title) {
  const notes = await listNotes();
  const hit = notes.find((n) => eq(n.id, title));
  return hit ? hit.id : null;
}

export async function readNote(id) {
  return fs.readFile(fileFor(id), 'utf8');
}

export async function writeNote(id, content) {
  await fs.writeFile(fileFor(id), content ?? '');
}

export async function renameNote(id, newId) {
  await fs.rename(fileFor(id), fileFor(newId));
}

export async function removeNote(id) {
  await fs.unlink(fileFor(id));
}

export function extractLinks(content) {
  const targets = [];
  for (const m of content.matchAll(LINK_RE)) {
    const t = m[1].trim();
    if (t && !targets.some((x) => eq(x, t))) targets.push(t);
  }
  return targets;
}

/**
 * Repoint every `[[oldTitle]]` in `content` at `newTitle`, preserving any
 * `#heading` and `|label` suffix. Returns the content unchanged if nothing matched.
 */
export function rewriteLinks(content, oldTitle, newTitle) {
  return content.replace(LINK_RE, (raw, target, heading = '', label = '') =>
    eq(target.trim(), oldTitle) ? `[[${newTitle}${heading}${label}]]` : raw,
  );
}

/**
 * Repoint inbound links across the whole vault after a rename.
 * Returns the ids of the notes that changed.
 */
export async function retargetLinks(oldTitle, newTitle) {
  const updated = [];
  for (const n of await loadAll()) {
    const next = rewriteLinks(n.content, oldTitle, newTitle);
    if (next !== n.content) {
      await writeNote(n.id, next);
      updated.push(n.id);
    }
  }
  return updated;
}

/** The first line of `content` carrying a link to `target`, for use as a snippet. */
function firstLinkLine(content, target) {
  for (const line of content.split('\n')) {
    if (extractLinks(line).some((t) => eq(t, target))) return line.trim().slice(0, 200);
  }
  return '';
}

/** Notes in `all` whose body links to `id`, with the first matching line as a snippet. */
export function backlinksIn(all, id) {
  return all
    .filter((n) => !eq(n.id, id) && extractLinks(n.body).some((t) => eq(t, id)))
    .map((n) => ({ id: n.id, title: n.title, snippet: firstLinkLine(n.body, id) }));
}

/** Notes whose content links to `id`, with the first matching line as a snippet. */
export async function backlinksFor(id) {
  return backlinksIn(await loadAll(), id);
}
