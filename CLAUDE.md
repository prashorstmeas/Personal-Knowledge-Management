# Personal Knowledge Management — LLM Wiki schema

This repo is two things:

1. **An app** — a local-first notes web app (Express + React). See README.md for architecture.
2. **A wiki** — the `notes/` folder is a knowledge base that the LLM builds and maintains, following the LLM Wiki pattern (`notes/raw/llm-wiki-karpathy.md`). The human curates sources and asks questions; the LLM does the summarizing, cross-referencing, filing, and bookkeeping.

## Wiki layout

- `notes/raw/` — **immutable raw sources.** Read from these; never edit them. New sources are dropped here as markdown files (kebab-case filenames, with a `Source:` URL line at the top when applicable). The app ignores subdirectories, so raw sources don't appear in the note list.
- `notes/*.md` — **the wiki.** LLM-generated and LLM-maintained pages: source summaries, concept pages, entity pages, syntheses. The filename **is** the note title (no `/ \ : * ? " < > | [ ] # ^` in titles). Link pages with `[[Title]]` or `[[Title|label]]` — backlinks are computed automatically.
- `notes/Index.md` — content catalog: every wiki page with a one-line summary, organized by category. Update it on every ingest.
- `notes/Log.md` — append-only chronological record. Each entry starts `## [YYYY-MM-DD] ingest|query|lint | Title` so it's greppable (`grep "^## \[" notes/Log.md | tail -5`).

## Operations

**Ingest** (a new source appears in `notes/raw/`):
1. Read the source fully.
2. Write or update a summary page for it in the wiki.
3. Update every relevant concept/entity page — add cross-references, note contradictions with existing claims rather than silently overwriting them.
4. Update `Index.md`; append to `Log.md`.

**Query** (the human asks a question):
1. Read `Index.md` first to find relevant pages, then drill in.
2. Synthesize an answer citing wiki pages with `[[links]]`.
3. If the answer is durable (a comparison, an analysis, a discovered connection), file it back into the wiki as a new page and index it.

**Lint** (periodic health check): run `npm run lint:wiki` for the structural checks — broken links, heading/filename mismatches, pages missing from `Index.md`, orphan pages. Then read for what a script can't see: contradictions between pages, stale claims superseded by newer sources, concepts mentioned often but lacking their own page, and missing cross-references. Report findings; fix with the human's direction.

## Conventions

- Every wiki page starts with a `# Title` heading matching the filename.
- Prefer many small linked pages over few long ones — connections are the point.
- When a claim comes from a source, name the source page (e.g. "per [[LLM Wiki]]").
- Never modify anything under `notes/raw/`.

## App constraints that affect the wiki

- Notes live flat in `notes/` — the server does not scan subdirectories.
- Renaming a note **through the app** rewrites inbound `[[links]]` automatically. Renaming a file on disk does not — update inbound links yourself, then run `npm run lint:wiki`.
- Deleting a note leaves inbound links dangling; re-point or remove them.
