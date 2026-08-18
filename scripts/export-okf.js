#!/usr/bin/env node
/**
 * Exports the vault as a conformant Open Knowledge Format bundle (OKF v0.2).
 *
 * The vault itself stores OKF frontmatter, but two of its conventions are
 * deliberately not OKF: notes are `[[wiki linked]]` (the app's whole premise)
 * and reserved files are capitalised because a filename doubles as a note
 * title. Rather than give those up, this script emits a bundle that any OKF
 * consumer can read:
 *
 *   - `[[Target|label]]` becomes `[label](/concepts/target.md)`
 *   - `Index.md`/`Log.md` become the reserved `index.md`/`log.md`
 *   - pages are filed under a directory per type, each with its own index
 *   - raw sources are copied in with generated frontmatter, so the bundle
 *     stands alone (the originals in `notes/raw/` are never touched)
 *
 * Usage: node scripts/export-okf.js [outDir]     (default: ./okf)
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { listNotes, notesDir, readNote } from '../server/store.js';
import { splitFrontmatter, joinFrontmatter } from '../server/frontmatter.js';

const OKF_VERSION = '0.2';

// Where each note type lands in the bundle.
const DIR_FOR_TYPE = { person: 'people', meta: 'meta', source: 'sources' };
const DEFAULT_DIR = 'concepts';

const SECTION_TITLES = {
  concepts: 'Concepts',
  people: 'People',
  meta: 'About this vault',
  sources: 'Raw sources',
};

const LINK_RE = /\[\[([^\][|#]+)(#[^\][|]*)?(\|[^\][]*)?\]\]/g;

// Fenced blocks and inline code, captured so a split keeps them as segments.
const CODE_RE = /(```[\s\S]*?```|`[^`\n]*`)/g;

/** Applies `fn` to the prose of `text`, leaving code spans and fences alone. */
const outsideCode = (text, fn) =>
  text.split(CODE_RE).map((seg, i) => (i % 2 === 1 ? seg : fn(seg))).join('');

const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** `## Some Heading` -> `some-heading`, matching how markdown anchors are formed. */
const anchor = (heading) => slug(heading.replace(/^#/, ''));

/**
 * Rewrites `[[wiki links]]` into bundle-relative markdown links.
 * Targets with no page become plain text — a broken link helps nobody.
 */
function rewriteToMarkdown(body, routes) {
  const dangling = [];
  // Wiki links shown as syntax inside code must survive verbatim; they are
  // documentation of the format, not links.
  const out = outsideCode(body, (prose) =>
    prose.replace(LINK_RE, (raw, target, heading = '', label = '') => {
      const route = routes.get(target.trim().toLowerCase());
      const text = (label ? label.slice(1) : target).trim();
      if (!route) {
        dangling.push(target.trim());
        return text;
      }
      return `[${text}](${route}${heading ? `#${anchor(heading)}` : ''})`;
    }),
  );
  return { out, dangling };
}

/**
 * Rewrites the vault's append-only log into OKF's log.md shape: newest first,
 * grouped under `YYYY-MM-DD` headings, entries prefixed with a bold kind.
 */
function rewriteLog(body, routes) {
  const entries = [];
  const ENTRY_RE = /^## \[(\d{4}-\d{2}-\d{2})\]\s*([^|]*?)\s*\|\s*(.+)$/gm;
  const matches = [...body.matchAll(ENTRY_RE)];

  matches.forEach((m, i) => {
    const start = m.index + m[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : body.length;
    entries.push({
      date: m[1],
      kind: m[2].trim(),
      title: m[3].trim(),
      prose: body.slice(start, end).trim(),
    });
  });

  const KINDS = { ingest: 'Creation', lint: 'Update', query: 'Update' };
  const byDate = new Map();
  for (const e of entries) {
    if (!byDate.has(e.date)) byDate.set(e.date, []);
    byDate.get(e.date).push(e);
  }

  const lines = ['# Log', ''];
  for (const date of [...byDate.keys()].sort().reverse()) {
    lines.push(`## ${date}`, '');
    for (const e of byDate.get(date)) {
      const prose = rewriteToMarkdown(e.prose, routes).out.replace(/\n+/g, ' ').trim();
      lines.push(`**${KINDS[e.kind] ?? 'Update'}** — ${e.title}. ${prose}`.trim(), '');
    }
  }
  return lines.join('\n');
}

/** `* [Title](path) - description` entries, the shape OKF specifies for indexes. */
const indexEntry = (title, route, description) =>
  `* [${title}](${route})${description ? ` - ${description}` : ''}`;

async function main() {
  const outDir = path.resolve(process.argv[2] ?? 'okf');
  const vault = notesDir();

  // ---- Load the vault -----------------------------------------------------
  const pages = [];
  for (const n of await listNotes()) {
    const content = await readNote(n.id);
    const { data, body } = splitFrontmatter(content);
    pages.push({ id: n.id, meta: data ?? {}, body });
  }

  // ---- Load the raw sources as first-class concepts ------------------------
  const rawDir = path.join(vault, 'raw');
  const rawFiles = (await fs.readdir(rawDir).catch(() => [])).filter((f) => f.endsWith('.md'));
  const sources = [];
  for (const file of rawFiles) {
    const text = await fs.readFile(path.join(rawDir, file), 'utf8');
    const title = /^#\s+(.+)$/m.exec(text)?.[1]?.trim() ?? file.replace(/\.md$/, '');
    const resource = /^Source:\s*(\S+)/m.exec(text)?.[1];
    sources.push({
      id: file.replace(/\.md$/, ''),
      title,
      resource,
      // The raw file, minus the `Source:` line that becomes the resource field.
      body: text.replace(/^Source:.*\r?\n+/m, ''),
    });
  }

  // ---- Decide where everything lives, then rewrite links -------------------
  const routes = new Map();
  for (const p of pages) {
    const id = p.id.toLowerCase();
    if (id === 'index') routes.set(id, '/index.md');
    else if (id === 'log') routes.set(id, '/log.md');
    else routes.set(id, `/${DIR_FOR_TYPE[p.meta.type] ?? DEFAULT_DIR}/${slug(p.id)}.md`);
  }

  await fs.rm(outDir, { recursive: true, force: true });
  await fs.mkdir(outDir, { recursive: true });

  const dangling = new Set();
  const written = [];

  // ---- Concept pages ------------------------------------------------------
  for (const p of pages) {
    const id = p.id.toLowerCase();
    if (id === 'index' || id === 'log') continue;

    const { out, dangling: d } = rewriteToMarkdown(p.body, routes);
    d.forEach((t) => dangling.add(t));

    const route = routes.get(id);
    const file = path.join(outDir, route.slice(1));
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, joinFrontmatter(p.meta, out.trim() + '\n'));
    written.push({ route, title: p.meta.title ?? p.id, description: p.meta.description, dir: path.dirname(route.slice(1)) });
  }

  // ---- Raw sources --------------------------------------------------------
  for (const s of sources) {
    const route = `/sources/${slug(s.id)}.md`;
    const file = path.join(outDir, route.slice(1));
    await fs.mkdir(path.dirname(file), { recursive: true });
    const meta = { type: 'source', title: s.title };
    if (s.resource) meta.resource = s.resource;
    meta.status = 'stable';
    await fs.writeFile(file, joinFrontmatter(meta, s.body.trim() + '\n'));
    written.push({ route, title: s.title, description: s.resource, dir: 'sources' });
  }

  // ---- Per-directory indexes ---------------------------------------------
  const dirs = [...new Set(written.map((w) => w.dir))].sort();
  for (const dir of dirs) {
    const items = written.filter((w) => w.dir === dir).sort((a, b) => a.title.localeCompare(b.title));
    const lines = [`# ${SECTION_TITLES[dir] ?? dir}`, ''];
    for (const it of items) lines.push(indexEntry(it.title, it.route, it.description));
    await fs.writeFile(
      path.join(outDir, dir, 'index.md'),
      joinFrontmatter({ type: 'index', title: SECTION_TITLES[dir] ?? dir }, lines.join('\n') + '\n'),
    );
  }

  // ---- Root index ---------------------------------------------------------
  const source = pages.find((p) => p.id.toLowerCase() === 'index');
  const rootMeta = {
    type: 'index',
    title: source?.meta.title ?? 'Index',
    description: source?.meta.description,
    okf_version: OKF_VERSION,
    generated: { by: 'process:okf-export', at: new Date().toISOString() },
  };
  const rootLines = ['# Index', '', source?.meta.description ?? '', ''];
  for (const dir of dirs) {
    rootLines.push(`## ${SECTION_TITLES[dir] ?? dir}`, '');
    for (const it of written
      .filter((w) => w.dir === dir)
      .sort((a, b) => a.title.localeCompare(b.title))) {
      rootLines.push(indexEntry(it.title, it.route, it.description));
    }
    rootLines.push('');
  }
  rootLines.push('## Log', '', indexEntry('Log', '/log.md', 'chronological record of ingests, queries and lint passes'));
  await fs.writeFile(path.join(outDir, 'index.md'), joinFrontmatter(rootMeta, rootLines.join('\n') + '\n'));

  // ---- Log ----------------------------------------------------------------
  const log = pages.find((p) => p.id.toLowerCase() === 'log');
  if (log) {
    await fs.writeFile(
      path.join(outDir, 'log.md'),
      joinFrontmatter({ type: 'log', title: 'Log' }, rewriteLog(log.body, routes) + '\n'),
    );
  }

  console.log(`OKF ${OKF_VERSION} bundle written to ${outDir}`);
  console.log(`  ${written.length} concepts across ${dirs.length} directories, plus index.md and log.md`);
  if (dangling.size > 0) {
    console.log(`  ${dangling.size} dangling link(s) flattened to text: ${[...dangling].join(', ')}`);
  }
}

await main();
