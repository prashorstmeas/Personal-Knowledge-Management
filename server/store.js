import fs from 'node:fs/promises';
import path from 'node:path';

export const NOTES_DIR = process.env.NOTES_DIR
  ? path.resolve(process.env.NOTES_DIR)
  : path.join(process.cwd(), 'notes');

// Matches [[Target]], [[Target|label]], [[Target#heading]]
const LINK_RE = /\[\[([^\][|#]+)(?:#[^\][|]*)?(?:\|[^\][]*)?\]\]/g;

// Matches #tag (letters, digits, _, -, / for nested tags). Not markdown headings,
// which are "# " with a trailing space, nor "#" inside a word (e.g. C#3 anchors).
const TAG_RE = /(?:^|[\s(])#([A-Za-z][\w\-/]*)/g;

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

/**
 * Rewrite every `[[id]]` / `[[id|label]]` / `[[id#heading]]` reference across the
 * vault to point at `newId`, preserving any label and heading. Case-insensitive on
 * the target. Returns the number of files changed.
 */
export async function rewriteLinks(oldId, newId) {
  const oldLower = oldId.toLowerCase();
  const notes = await listNotes();
  let changed = 0;
  for (const n of notes) {
    const content = await readNote(n.id);
    let touched = false;
    const next = content.replace(LINK_RE, (match, target) => {
      if (target.trim().toLowerCase() !== oldLower) return match;
      touched = true;
      // Keep any "#heading" and/or "|label" suffix; swap only the target.
      const inner = match.slice(2, -2); // target(#heading)?(|label)?
      const cut = inner.search(/[#|]/);
      const tail = cut === -1 ? '' : inner.slice(cut);
      return `[[${newId}${tail}]]`;
    });
    if (touched && next !== content) {
      await writeNote(n.id, next);
      changed++;
    }
  }
  return changed;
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

/** Fenced code blocks would produce false-positive tags; strip them first. */
function stripCodeBlocks(content) {
  return content.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
}

export function extractTags(content) {
  const tags = [];
  for (const m of stripCodeBlocks(content).matchAll(TAG_RE)) {
    const t = m[1];
    if (!tags.some((x) => x.toLowerCase() === t.toLowerCase())) tags.push(t);
  }
  return tags;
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

/** Read every note once. Returns [{ id, title, content, mtime }]. */
async function readAll() {
  const notes = await listNotes();
  return Promise.all(
    notes.map(async (n) => ({ ...n, content: await readNote(n.id) })),
  );
}

/**
 * Full-text search across titles and body. Title matches rank first, then by
 * number of body hits. Each result carries a context snippet around the match.
 */
export async function searchNotes(query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const all = await readAll();
  const results = [];
  for (const n of all) {
    const titleHit = n.id.toLowerCase().includes(q);
    const lines = n.content.split('\n');
    let bodyHits = 0;
    let snippet = '';
    for (const line of lines) {
      const idx = line.toLowerCase().indexOf(q);
      if (idx === -1) continue;
      bodyHits++;
      if (!snippet) {
        const start = Math.max(0, idx - 40);
        snippet = (start > 0 ? '…' : '') + line.slice(start, idx + q.length + 60).trim();
      }
    }
    if (!titleHit && bodyHits === 0) continue;
    results.push({ id: n.id, title: n.title, titleHit, bodyHits, snippet });
  }
  results.sort(
    (a, b) => Number(b.titleHit) - Number(a.titleHit) || b.bodyHits - a.bodyHits,
  );
  return results;
}

/** Nodes (notes) and directed edges (resolved links) for the graph view. */
export async function graph() {
  const all = await readAll();
  const byLower = new Map(all.map((n) => [n.id.toLowerCase(), n.id]));
  const degree = new Map(all.map((n) => [n.id, 0]));
  const edges = [];
  for (const n of all) {
    for (const target of extractLinks(n.content)) {
      const real = byLower.get(target.toLowerCase());
      if (!real || real === n.id) continue;
      edges.push({ source: n.id, target: real });
      degree.set(n.id, degree.get(n.id) + 1);
      degree.set(real, degree.get(real) + 1);
    }
  }
  const nodes = all.map((n) => ({ id: n.id, title: n.title, degree: degree.get(n.id) }));
  return { nodes, edges };
}

/** Every tag with the notes that carry it, sorted by frequency. */
export async function allTags() {
  const all = await readAll();
  const map = new Map(); // lowerTag -> { tag, notes: [] }
  for (const n of all) {
    for (const tag of extractTags(n.content)) {
      const key = tag.toLowerCase();
      if (!map.has(key)) map.set(key, { tag, notes: [] });
      map.get(key).notes.push({ id: n.id, title: n.title });
    }
  }
  return [...map.values()]
    .map((t) => ({ tag: t.tag, count: t.notes.length, notes: t.notes }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

/**
 * Wiki health, mirroring the CLAUDE.md "lint" operation:
 *  - orphans: notes with no inbound links from any other note
 *  - unresolved: [[links]] whose target note doesn't exist, with who points there
 */
export async function health() {
  const all = await readAll();
  const byLower = new Map(all.map((n) => [n.id.toLowerCase(), n.id]));
  const inbound = new Map(all.map((n) => [n.id, 0]));
  const unresolved = new Map(); // lowerTarget -> { target, from: [] }
  for (const n of all) {
    for (const target of extractLinks(n.content)) {
      const real = byLower.get(target.toLowerCase());
      if (real) {
        if (real !== n.id) inbound.set(real, inbound.get(real) + 1);
      } else {
        const key = target.toLowerCase();
        if (!unresolved.has(key)) unresolved.set(key, { target, from: [] });
        unresolved.get(key).from.push({ id: n.id, title: n.title });
      }
    }
  }
  const orphans = all
    .filter((n) => inbound.get(n.id) === 0)
    .map((n) => ({ id: n.id, title: n.title }));
  return {
    total: all.length,
    orphans,
    unresolved: [...unresolved.values()].sort((a, b) => b.from.length - a.from.length),
  };
}
