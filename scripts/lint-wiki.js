#!/usr/bin/env node
/**
 * Structural health check for the wiki (the `Lint` operation in CLAUDE.md).
 *
 * Reports, and exits non-zero on:
 *   - links pointing at pages that do not exist
 *   - pages missing a `# Title` heading matching their filename
 *   - pages absent from Index.md
 *
 * Reports, without failing:
 *   - orphan pages that nothing links to
 *
 * Judgement calls — contradictions between pages, stale claims, concepts that
 * deserve their own page — still need a human or an LLM reading the prose.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { extractLinks, listNotes, notesDir, readNote } from '../server/store.js';

// Pages reachable by other means; nothing is expected to link to them.
const ENTRY_POINTS = new Set(['index', 'log', 'welcome']);

// The catalog and the journal reference everything by construction, so links
// from them don't count as evidence that a page is reachable.
const NOT_INBOUND = new Set(['index', 'log']);

/** Strip fenced blocks and inline code so `[[links]]` shown as syntax don't count. */
function stripCode(content) {
  return content.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
}

/**
 * Targets a page deliberately leaves dangling, declared in the page itself:
 *
 *     <!-- lint-ignore-link: Someday Projects -->
 *
 * Used for links that demonstrate the missing-link affordance.
 */
function ignoredLinks(content) {
  const ignored = new Set();
  for (const m of content.matchAll(/<!--\s*lint-ignore-link:\s*(.+?)\s*-->/g)) {
    ignored.add(m[1].toLowerCase());
  }
  return ignored;
}

const rel = (id) => path.join(path.basename(notesDir()), `${id}.md`);

async function main() {
  const notes = await listNotes();
  const pages = await Promise.all(
    notes.map(async (n) => ({ id: n.id, content: await readNote(n.id) })),
  );
  const byId = new Map(pages.map((p) => [p.id.toLowerCase(), p]));

  const errors = [];
  const warnings = [];

  // Every link resolves to a page.
  const linkedTo = new Set();
  for (const page of pages) {
    const ignored = ignoredLinks(page.content);
    const counts = !NOT_INBOUND.has(page.id.toLowerCase());
    for (const target of extractLinks(stripCode(page.content))) {
      if (byId.has(target.toLowerCase())) {
        if (counts) linkedTo.add(target.toLowerCase());
      } else if (!ignored.has(target.toLowerCase())) {
        errors.push(`${rel(page.id)}: link to [[${target}]] has no page`);
      }
    }
  }

  // Every page opens with a heading matching its filename.
  for (const page of pages) {
    const heading = /^#\s+(.+)$/m.exec(page.content)?.[1]?.trim();
    if (!heading) {
      errors.push(`${rel(page.id)}: no "# Title" heading`);
    } else if (heading.toLowerCase() !== page.id.toLowerCase()) {
      errors.push(`${rel(page.id)}: heading "${heading}" does not match the filename`);
    }
  }

  // Every page is catalogued in the Index.
  const index = byId.get('index');
  if (!index) {
    errors.push('notes/Index.md is missing');
  } else {
    const indexed = new Set(extractLinks(index.content).map((t) => t.toLowerCase()));
    for (const page of pages) {
      if (page.id.toLowerCase() === 'index') continue;
      if (!indexed.has(page.id.toLowerCase())) {
        errors.push(`${rel(page.id)}: not listed in Index.md`);
      }
    }
  }

  // Pages nothing links to are hard to stumble on.
  for (const page of pages) {
    const id = page.id.toLowerCase();
    if (!linkedTo.has(id) && !ENTRY_POINTS.has(id)) {
      warnings.push(`${rel(page.id)}: orphan — no other page links here`);
    }
  }

  // Raw sources are immutable inputs; the vault should not link into them.
  const rawDir = path.join(notesDir(), 'raw');
  const raw = await fs.readdir(rawDir).catch(() => []);

  for (const w of warnings) console.warn(`warn  ${w}`);
  for (const e of errors) console.error(`error ${e}`);

  console.log(
    `\n${pages.length} pages, ${raw.length} raw sources — ` +
      `${errors.length} error(s), ${warnings.length} warning(s)`,
  );
  process.exitCode = errors.length > 0 ? 1 : 0;
}

await main();
