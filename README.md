# Personal Knowledge Management

A local-first knowledge base with **bidirectional links**. Notes are plain markdown files in `notes/` — the folder doubles as an Obsidian-compatible vault — with a web UI for editing, linking, and browsing backlinks.

## Features

- `[[Wiki-style]]` links between notes, with `[[Target|custom labels]]`
- **Linked mentions**: every note shows which other notes link to it, with context snippets
- Click a link to a note that doesn't exist yet and it's created instantly
- **Full-text search** across titles *and* body text, with context snippets
- **Graph view**: an interactive, dependency-free force-directed map of the whole vault — node size scales with link degree, hover to highlight a note's neighbourhood, click to open
- **Tags**: write `#tag` (or `#nested/tag`) anywhere; the Tags panel groups notes by tag
- **Wiki health panel**: surfaces orphan notes (nothing links to them) and unresolved `[[links]]` (targets that don't exist yet) — mirrors the "lint" workflow
- **Rename rewrites links**: renaming a note updates every `[[link]]` pointing at it across the vault, preserving `|labels` and `#headings`
- **Dark mode** toggle (remembered across sessions)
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

| Method | Path             | Description                                                        |
| ------ | ---------------- | ----------------------------------------------------------------- |
| GET    | `/api/notes`     | List notes (newest first)                                         |
| POST   | `/api/notes`     | Create `{ title, content? }`                                      |
| GET    | `/api/notes/:id` | Note content + outgoing links + backlinks                        |
| PUT    | `/api/notes/:id` | Update `{ content? }` and/or rename `{ title? }` (rewrites links) |
| DELETE | `/api/notes/:id` | Delete the note file                                             |
| GET    | `/api/search?q=` | Full-text search over titles + body, ranked, with snippets       |
| GET    | `/api/graph`     | `{ nodes, edges }` of resolved links for the graph view          |
| GET    | `/api/tags`      | Every `#tag` with the notes carrying it, by frequency            |
| GET    | `/api/health`    | Orphan notes and unresolved links (wiki lint)                    |

## Known limitations

- Backlinks, search, graph, tags, and health are each computed by a full scan on every request — fine for hundreds of notes, would need an index for many thousands.
- The graph runs a fixed-iteration layout in the browser; it's tuned for up to a few hundred nodes.
