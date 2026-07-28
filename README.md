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
npm test           # server, API and markdown tests (node:test, no test deps)
npm run typecheck  # tsc --noEmit
npm run lint:wiki  # structural health check of the notes/ vault
npm run check      # all three
```

`lint:wiki` implements the vault's Lint operation: it fails on links pointing at
pages that don't exist, pages whose `# Title` heading doesn't match the filename,
and pages missing from `Index.md`; it warns about orphan pages nothing links to.
A page can declare a deliberately dangling link with
`<!-- lint-ignore-link: Some Page -->`.

## Architecture

- `server/` — Express API. `app.js` builds the app, `index.js` starts it, `store.js` is the vault layer. Notes are `.md` files; the note title **is** the filename. Backlinks are computed by scanning all notes for `[[Title]]` references (case-insensitive).
- `client/` — React + Vite + TypeScript. Markdown rendering via `marked` with a custom wiki-link tokenizer in `markdown.ts`.
- Note content is untrusted input: the renderer escapes embedded HTML and drops URLs outside an `http`/`https`/`mailto`/`tel` allowlist, because the result is injected as HTML.

## API

| Method | Path             | Description                                      |
| ------ | ---------------- | ------------------------------------------------ |
| GET    | `/api/notes`     | List notes (newest first)                        |
| POST   | `/api/notes`     | Create `{ title, content? }`                     |
| GET    | `/api/notes/:id` | Note content + outgoing links + backlinks        |
| PUT    | `/api/notes/:id` | Update `{ content? }` and/or rename `{ title? }` |
| DELETE | `/api/notes/:id` | Delete the note file                             |

`GET /api/notes/:id` resolves the title case-insensitively. A rename responds
with `relinked`: the ids of the notes whose links were repointed.

## Known limitations

- Deleting a note leaves inbound `[[links]]` dangling (they become "missing" links). `npm run lint:wiki` finds them.
- Backlinks are computed by a full scan on each request — fine for hundreds of notes, would need an index for many thousands.
- There is no locking: two writers editing the same note will clobber each other.
