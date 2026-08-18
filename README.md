# Personal Knowledge Management

A local-first knowledge base with **bidirectional links**. Notes are plain markdown files in `notes/` — the folder doubles as an Obsidian-compatible vault — with a web UI for editing, linking, and browsing backlinks.

## Features

- `[[Wiki-style]]` links between notes, with `[[Target|custom labels]]`
- **Linked mentions**: every note shows which other notes link to it, with context snippets
- Click a link to a note that doesn't exist yet and it's created instantly
- Renaming a note repoints every inbound `[[link]]`, so the graph stays intact
- Markdown editing with live preview and autosave
- Search-or-create box: type a title, press Enter
- Plain `.md` files on disk — no database, no lock-in

## Getting started

```bash
npm install
npm run dev        # API on :3001, UI on http://localhost:5173
```

Production build:

```bash
npm run build
npm start          # serves UI + API on http://localhost:3001
```

Set `NOTES_DIR=/path/to/vault` to use a different notes folder (defaults to `./notes`).

Requires Node 22.18 or newer.

## Checks

```bash
npm test            # server, API, markdown and tooling tests (node:test)
npm run typecheck   # tsc --noEmit
npm run lint:wiki   # structural + OKF health check of the notes/ vault
npm run check       # all three
npm run export:okf  # write a portable OKF bundle to ./okf
```

`lint:wiki` implements the vault's Lint operation. It fails on links pointing at
pages that don't exist, pages whose `# Title` heading doesn't match the filename,
pages missing from `Index.md`, and frontmatter that breaks the OKF rules below;
it warns about orphan pages and pages past their `stale_after` date. A page can
declare a deliberately dangling link with `<!-- lint-ignore-link: Some Page -->`.

## Knowledge format

Notes carry [Open Knowledge Format](https://github.com/GoogleCloudPlatform/knowledge-catalog/tree/main/okf)
(OKF v0.2) metadata in YAML frontmatter — Google Cloud's vendor-neutral
specification for knowledge that AI agents read:

```yaml
---
type: concept
title: Memex
description: Bush's 1945 device; associative trails as the ancestor of linking
tags: [history, tools]
sources:
  - id: bush-as-we-may-think
    title: As We May Think — Vannevar Bush (The Atlantic Monthly, July 1945)
    resource: https://www.w3.org/History/1945/vbush/vbush-all.shtml
generated: { by: process:llm-wiki-ingest, at: 2026-07-07T00:00:00Z }
---
```

`type` is the only field OKF requires. The rest is optional but checked when
present: `status` must be `draft`/`stable`/`deprecated`, actor fields must read
`<producer>/<version>`, `human:<id>` or `process:<id>`, and every entry in
`sources` needs a `resource`. The app renders `type`, `status`, tags and the
trust tier implied by `verified` as chips above each note.

Two vault conventions deliberately diverge from the spec: notes are
`[[wiki linked]]`, and `Index.md`/`Log.md` are capitalised because a filename
doubles as a note title. `npm run export:okf` reconciles both by generating a
conformant bundle — wiki links become bundle-relative markdown links, the
reserved files become `index.md`/`log.md`, pages are filed by type, and the raw
sources are copied in with generated frontmatter. The vault keeps the ergonomics;
the bundle is what you hand to another agent.

## Architecture

- `server/` — Express API. `app.js` builds the app, `index.js` starts it, `store.js` is the vault layer. Notes are `.md` files; the note title **is** the filename. Backlinks are computed by scanning all notes for `[[Title]]` references (case-insensitive).
- `client/` — React + Vite + TypeScript. Markdown rendering via `marked` with a custom wiki-link tokenizer in `markdown.ts`.
- `scripts/` — `lint-wiki.js` (health check) and `export-okf.js` (portable bundle).
- Note content is untrusted input: the renderer escapes embedded HTML and drops URLs outside an `http`/`https`/`mailto`/`tel` allowlist, because the result is injected as HTML.

## API

| Method | Path             | Description                                      |
| ------ | ---------------- | ------------------------------------------------ |
| GET    | `/api/notes`     | List notes (newest first)                        |
| POST   | `/api/notes`     | Create `{ title, content? }`                     |
| GET    | `/api/notes/:id` | Note content + outgoing links + backlinks        |
| PUT    | `/api/notes/:id` | Update `{ content? }` and/or rename `{ title? }` |
| DELETE | `/api/notes/:id` | Delete the note file                             |

`GET /api/notes/:id` resolves the title case-insensitively and returns `meta`
(parsed frontmatter, or `null`), `metaError`, and `body` (the markdown without
the frontmatter block) alongside the whole `content`. A rename responds with
`relinked`: the ids of the notes whose links were repointed.

## Known limitations

- Deleting a note leaves inbound `[[links]]` dangling (they become "missing" links). `npm run lint:wiki` finds them.
- Backlinks are computed by a full scan on each request — fine for hundreds of notes, would need an index for many thousands.
- There is no locking: two writers editing the same note will clobber each other.
