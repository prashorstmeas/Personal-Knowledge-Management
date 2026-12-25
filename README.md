# Personal Knowledge Management

[![CI](https://github.com/prashorstmeas/Personal-Knowledge-Management/actions/workflows/ci.yml/badge.svg)](https://github.com/prashorstmeas/Personal-Knowledge-Management/actions/workflows/ci.yml)

**Author:** Prashorst (Eric) Meas

A local-first knowledge base with **bidirectional links**. Notes are plain markdown files in `notes/` — the folder doubles as an Obsidian-compatible vault — with a web UI for editing, linking, and browsing backlinks.

## Features

- `[[Wiki-style]]` links between notes, with `[[Target|custom labels]]`
- **Linked mentions**: every note shows which other notes link to it, with context snippets
- Click a link to a note that doesn't exist yet and it's created instantly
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

## Architecture

- `server/` — Express API. Notes are `.md` files; the note title **is** the filename. Backlinks are computed by scanning all notes for `[[Title]]` references (case-insensitive).
- `client/` — React + Vite + TypeScript. Markdown rendering via `marked` with a custom wiki-link tokenizer.

## API

| Method | Path             | Description                                      |
| ------ | ---------------- | ------------------------------------------------ |
| GET    | `/api/notes`     | List notes (newest first)                        |
| POST   | `/api/notes`     | Create `{ title, content? }`                     |
| GET    | `/api/notes/:id` | Note content + outgoing links + backlinks        |
| PUT    | `/api/notes/:id` | Update `{ content? }` and/or rename `{ title? }` |
| DELETE | `/api/notes/:id` | Delete the note file                             |

## Known limitations

- Renaming a note does not rewrite `[[links]]` pointing at the old title (they become "missing" links).
- Backlinks are computed by a full scan on each request — fine for hundreds of notes, would need an index for many thousands.
