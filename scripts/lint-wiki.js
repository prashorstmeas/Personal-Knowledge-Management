#!/usr/bin/env node
/**
 * Structural health check for the wiki (the `Lint` operation in CLAUDE.md).
 *
 * Covers both the vault's own conventions and conformance to the Open
 * Knowledge Format (OKF v0.2), which this vault stores its metadata in.
 *
 * Reports, and exits non-zero on:
 *   - frontmatter that is missing, unparseable, or has no `type` (OKF's only
 *     hard requirement)
 *   - frontmatter fields that contradict the spec's vocabulary
 *   - links pointing at pages that do not exist
 *   - pages missing a `# Title` heading matching their filename
 *   - pages absent from Index.md
 *
 * Reports, without failing:
 *   - orphan pages that nothing links to
 *   - pages past their `stale_after` date
 *
 * Judgement calls — contradictions between pages, stale claims, concepts that
 * deserve their own page — still need a human or an LLM reading the prose.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { extractLinks, listNotes, notesDir, readNote } from '../server/store.js';
import { splitFrontmatter } from '../server/frontmatter.js';

// Pages reachable by other means; nothing is expected to link to them.
const ENTRY_POINTS = new Set(['index', 'log', 'welcome']);

// The catalog and the journal reference everything by construction, so links
// from them don't count as evidence that a page is reachable.
const NOT_INBOUND = new Set(['index', 'log']);

const STATUSES = new Set(['draft', 'stable', 'deprecated']);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// OKF actor convention: `<producer>/<version>`, `human:<id>` or `process:<id>`.
const ACTOR = /^(?:human:|process:).+$|^[^/\s]+\/[^/\s]+$/;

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

/** OKF frontmatter conformance for one page. */
function checkFrontmatter(page, { errors, warnings, today }) {
  const where = rel(page.id);
  const isRoot = page.id.toLowerCase() === 'index';

  if (page.error) {
    errors.push(`${where}: frontmatter does not parse — ${page.error}`);
    return;
  }
  if (!page.data) {
    errors.push(`${where}: no YAML frontmatter (OKF requires it on every concept)`);
    return;
  }

  const meta = page.data;

  if (typeof meta.type !== 'string' || !meta.type.trim()) {
    errors.push(`${where}: frontmatter has no non-empty "type"`);
  }
  if (meta.title !== undefined && meta.title !== page.id) {
    errors.push(`${where}: frontmatter title "${meta.title}" does not match the filename`);
  }
  if (meta.status !== undefined && !STATUSES.has(meta.status)) {
    errors.push(`${where}: status "${meta.status}" is not draft, stable or deprecated`);
  }
  if (meta.tags !== undefined && !Array.isArray(meta.tags)) {
    errors.push(`${where}: tags must be a list`);
  }
  if (meta.okf_version !== undefined && !isRoot) {
    errors.push(`${where}: okf_version belongs only in the bundle-root index`);
  }

  if (meta.stale_after !== undefined) {
    if (!ISO_DATE.test(String(meta.stale_after))) {
      errors.push(`${where}: stale_after "${meta.stale_after}" is not a YYYY-MM-DD date`);
    } else if (String(meta.stale_after) < today) {
      warnings.push(`${where}: past its stale_after date (${meta.stale_after}) — worth re-reading`);
    }
  }

  for (const [field, value] of [
    ['generated', meta.generated],
    ...[].concat(meta.verified ?? []).map((v) => ['verified', v]),
  ]) {
    if (value === undefined) continue;
    if (typeof value !== 'object' || value === null) {
      errors.push(`${where}: ${field} must be a mapping of { by, at }`);
      continue;
    }
    if (value.by !== undefined && !ACTOR.test(String(value.by))) {
      errors.push(
        `${where}: ${field}.by "${value.by}" is not an OKF actor ` +
          `(<producer>/<version>, human:<id> or process:<id>)`,
      );
    }
    if (value.at !== undefined && Number.isNaN(Date.parse(value.at))) {
      errors.push(`${where}: ${field}.at "${value.at}" is not an ISO-8601 datetime`);
    }
  }

  if (meta.sources !== undefined) {
    if (!Array.isArray(meta.sources)) {
      errors.push(`${where}: sources must be a list`);
    } else {
      meta.sources.forEach((s, i) => {
        if (!s || typeof s !== 'object' || !s.resource) {
          errors.push(`${where}: sources[${i}] has no "resource" (required by OKF)`);
        }
      });
    }
  }
}

async function main() {
  const notes = await listNotes();
  const pages = await Promise.all(
    notes.map(async (n) => {
      const content = await readNote(n.id);
      return { id: n.id, content, ...splitFrontmatter(content) };
    }),
  );
  const byId = new Map(pages.map((p) => [p.id.toLowerCase(), p]));

  const errors = [];
  const warnings = [];
  const today = new Date().toISOString().slice(0, 10);

  for (const page of pages) checkFrontmatter(page, { errors, warnings, today });

  // Every link resolves to a page. Links live in the body, never the metadata.
  const linkedTo = new Set();
  for (const page of pages) {
    const ignored = ignoredLinks(page.body);
    const counts = !NOT_INBOUND.has(page.id.toLowerCase());
    for (const target of extractLinks(stripCode(page.body))) {
      if (byId.has(target.toLowerCase())) {
        if (counts) linkedTo.add(target.toLowerCase());
      } else if (!ignored.has(target.toLowerCase())) {
        errors.push(`${rel(page.id)}: link to [[${target}]] has no page`);
      }
    }
  }

  // Every page opens with a heading matching its filename.
  for (const page of pages) {
    const heading = /^#\s+(.+)$/m.exec(page.body)?.[1]?.trim();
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
    const indexed = new Set(extractLinks(index.body).map((t) => t.toLowerCase()));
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

  // Cited sources should exist. Bundle-relative paths point into the vault.
  const rawDir = path.join(notesDir(), 'raw');
  const raw = new Set(await fs.readdir(rawDir).catch(() => []));
  for (const page of pages) {
    for (const s of page.data?.sources ?? []) {
      const resource = String(s?.resource ?? '');
      if (!resource.startsWith('/raw/')) continue;
      if (!raw.has(path.basename(resource))) {
        warnings.push(`${rel(page.id)}: cited source ${resource} is not in raw/`);
      }
    }
  }

  for (const w of warnings) console.warn(`warn  ${w}`);
  for (const e of errors) console.error(`error ${e}`);

  const typed = pages.filter((p) => p.data?.type).length;
  console.log(
    `\n${pages.length} pages (${typed} with an OKF type), ${raw.size} raw sources — ` +
      `${errors.length} error(s), ${warnings.length} warning(s)`,
  );
  process.exitCode = errors.length > 0 ? 1 : 0;
}

await main();
