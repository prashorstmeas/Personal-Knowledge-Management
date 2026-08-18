---
type: log
title: Log
description: chronological record of ingests, queries, and lint passes
tags:
  - meta
generated:
  by: process:llm-wiki-ingest
  at: 2026-07-07T00:00:00Z
---

# Log

Append-only record of wiki activity. Grep it: `grep "^## \[" notes/Log.md | tail -5`

## [2026-07-07] ingest | LLM Wiki (Karpathy gist)

Adopted the LLM Wiki pattern for this vault. Filed the gist as the first raw source (`raw/llm-wiki-karpathy.md`), wrote [[LLM Wiki]], created [[Index]] and this log, and added the schema in `CLAUDE.md` at the repo root.

## [2026-07-07] ingest | Zettelkasten cluster (council batch)

Researcher agent filed 3 sources (Luhmann's 1981 essay, Schmidt 2018 on the card index, zettelkasten.de introduction) and wrote [[Zettelkasten]], [[Niklas Luhmann]], [[Folgezettel]], [[Atomic Notes]].

## [2026-07-07] ingest | Memex & hypertext history cluster (council batch)

Researcher agent filed 4 sources (Bush's "As We May Think", Engelbart 1962, Nelson retrospective, hypertext timeline) and wrote [[Memex]], [[Vannevar Bush]], [[Hypertext]], [[Ted Nelson]], [[Douglas Engelbart]].

## [2026-07-07] ingest | Tools for thought cluster (council batch)

Researcher agent filed 4 sources (Matuschak–Nielsen, evergreen notes, Eliason on Roam, Nielsen on Anki) and wrote [[Tools for Thought]], [[Evergreen Notes]], [[Spaced Repetition]], [[Roam Research and Obsidian]].

## [2026-07-07] ingest | LLMs & knowledge work cluster (council batch)

Researcher agent filed 3 sources (RAG failure points, MemGPT, Anthropic context engineering) and wrote [[RAG]], [[LLM Memory]], [[Context Engineering]], [[Agentic Knowledge Bases]].

## [2026-07-07] lint | post-batch integration pass

Checked all `[[links]]` against filenames: every target resolves; no orphan pages. Remaining unresolved targets are deliberate syntax illustrations in code spans plus the [[Welcome]] demo link `[[Someday Projects]]`. Rebuilt [[Index]] with category sections (methods, tools & history, LLMs, people, sources).

## [2026-07-28] lint | automated structural pass

Lint is now a script (`npm run lint:wiki`) rather than a manual read-through: it checks every `[[link]]` against the filenames, every `# Title` against its filename, and every page against [[Index]], and warns about orphans. Two findings, both fixed: [[Welcome]] opened with "# Welcome to your knowledge base" instead of its filename, and the deliberate dangling demo link in [[Bidirectional Links]] — previously recorded as living in [[Welcome]] — is now declared in-page with a `lint-ignore-link` marker so it stays a live demo without tripping the check. Links from [[Index]] and [[Log]] no longer count as inbound for orphan detection, since both reference everything by construction. All 23 pages pass clean.

## [2026-08-18] query | Adopting the Open Knowledge Format

Asked whether an OKF-style standard would benefit this vault. It would, and unusually directly: Google Cloud describes [[Open Knowledge Format]] as a formalisation of the very LLM-wiki pattern this vault already follows, and it is markdown + YAML frontmatter, so adopting it costs no editing ergonomics and no Obsidian compatibility. Considered and rejected the alternatives — RDF/SKOS is more expressive but hostile to plain-file editing, Schema.org/JSON-LD is not markdown-native, `llms.txt` solves website exposure rather than a knowledge graph, and MCP is an access protocol that would complement rather than replace a format.

Every page now carries OKF frontmatter: `type`, `title`, `description` (taken from [[Index]]), `tags`, `sources` derived from the raw files each page actually cites, and a `generated` actor. No `verified` entries were written — nothing here has been human-reviewed, and inventing that would defeat the point of the field. `stale_after` is set a year out on the four fastest-moving pages ([[RAG]], [[LLM Memory]], [[Context Engineering]], [[Agentic Knowledge Bases]]).

Two conventions deliberately diverge from the spec: `[[wiki links]]` instead of markdown links, and capitalised `Index.md`/`Log.md`, both because the app depends on them. `npm run export:okf` resolves this by generating a strictly conformant bundle instead — the vault keeps its ergonomics, the bundle is what travels. Wrote [[Open Knowledge Format]] and linked it from [[LLM Wiki]] and [[Agentic Knowledge Bases]].
