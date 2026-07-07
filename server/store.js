import fs from 'node:fs/promises';
import path from 'node:path';

export const NOTES_DIR = process.env.NOTES_DIR
  ? path.resolve(process.env.NOTES_DIR)
  : path.join(process.cwd(), 'notes');

// Matches [[Target]], [[Target|label]], [[Target#heading]]
const LINK_RE = /\[\[([^\][|#]+)(?:#[^\][|]*)?(?:\|[^\][]*)?\]\]/g;

export async function ensureDir() {
  await fs.mkdir(NOTES_DIR, { recursive: true });
}

export function sanitizeTitle(title) {
  const clean = title.replace(/[/\\:*?"<>|[\]#^]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) throw Object.assign(new Error('Title is empty or has no valid characters'), { status: 400 });
  return clean;
}

function fileFor(id) {
  const p = path.join(NOTES_DIR, `${id}.md`);
  if (path.dirname(p) !== NOTES_DIR) {
    throw Object.assign(new Error('Invalid note id'), { status: 400 });
  }
  return p;
}

export async function listNotes() {
  const files = await fs.readdir(NOTES_DIR);
  const notes = await Promise.all(
    files
      .filter((f) => f.endsWith('.md'))
      .map(async (f) => {
        const st = await fs.stat(path.join(NOTES_DIR, f));
        const id = f.slice(0, -3);
        return { id, title: id, mtime: st.mtimeMs };
      }),
  );
  notes.sort((a, b) => b.mtime - a.mtime);
  return notes;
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
  const lower = title.toLowerCase();
  const notes = await listNotes();
  const hit = notes.find((n) => n.id.toLowerCase() === lower);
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
    if (t && !targets.some((x) => x.toLowerCase() === t.toLowerCase())) targets.push(t);
  }
  return targets;
}

/** Notes whose content links to `id`, with the first matching line as a snippet. */
export async function backlinksFor(id) {
  const target = id.toLowerCase();
  const notes = await listNotes();
  const result = [];
  for (const n of notes) {
    if (n.id.toLowerCase() === target) continue;
    const content = await readNote(n.id);
    const links = extractLinks(content);
    if (!links.some((t) => t.toLowerCase() === target)) continue;
    const line =
      content.split('\n').find((l) => l.toLowerCase().includes(`[[${target}`)) ?? '';
    result.push({ id: n.id, title: n.title, snippet: line.trim().slice(0, 200) });
  }
  return result;
}
