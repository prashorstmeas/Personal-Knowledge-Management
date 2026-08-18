---
type: concept
title: LLM Wiki
description: "the pattern this vault follows: LLM-maintained persistent wiki over immutable raw sources (Karpathy)"
tags:
  - llm
  - knowledge-management
sources:
  - id: llm-wiki-karpathy
    title: LLM Wiki
    resource: /raw/llm-wiki-karpathy.md
generated:
  by: process:llm-wiki-ingest
  at: 2026-07-07T00:00:00Z
---

# LLM Wiki

**Source:** `raw/llm-wiki-karpathy.md` — Andrej Karpathy, [gist](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f). Ingested 2026-07-07.

A pattern for building personal knowledge bases with LLMs — and the pattern this vault now follows.

## The core idea

Most LLM-over-documents setups are RAG: retrieve chunks at query time, generate an answer, forget everything. Nothing accumulates. The LLM Wiki inverts this: the LLM **incrementally builds and maintains a persistent wiki** — interlinked markdown pages sitting between you and the raw sources. Each new source is read once, integrated everywhere it matters, and the synthesis stays current instead of being re-derived per question.

The division of labor: the human curates sources, directs analysis, and asks questions; the LLM does all the bookkeeping — summarizing, cross-referencing, filing, flagging contradictions. "Obsidian is the IDE; the LLM is the programmer; the wiki is the codebase." This works because wikis die from maintenance burden, and for an LLM the cost of maintenance is near zero.

## Architecture (three layers)

1. **Raw sources** — immutable source documents (here: `notes/raw/`).
2. **The wiki** — LLM-written markdown pages (here: `notes/`, rendered by this app via [[Bidirectional Links]]).
3. **The schema** — a config document telling the LLM the conventions and workflows (here: `CLAUDE.md` at the repo root).

## Operations

- **Ingest** — new source arrives; LLM summarizes it, updates every relevant page, updates [[Index]], appends to [[Log]]. One source can touch 10–15 pages.
- **Query** — LLM reads [[Index]] to locate pages, drills in, answers with citations. Durable answers get filed back into the wiki so explorations compound too.
- **Lint** — periodic health check: contradictions, stale claims, orphan pages, missing pages and cross-references.

## Notable details

- `index.md` (content catalog) plus an append-only, greppable `log.md` replace embedding infrastructure up to ~100 sources / hundreds of pages.
- The pattern echoes Vannevar Bush's **Memex** (1945) — a private, curated store where the associative trails matter as much as the documents. Bush couldn't solve who does the maintenance; the LLM is the answer.
- Applies beyond personal notes: research theses, book-companion wikis, team wikis fed by Slack/meetings, due diligence, trip planning.
- Optional tooling as the wiki grows: local markdown search like [qmd](https://github.com/tobi/qmd), Obsidian Web Clipper for capturing sources, Marp for slide output, Dataview over frontmatter.

## Open threads

- The gist is intentionally abstract — schema conventions here should co-evolve as we learn what works (see [[Ideas]]). Partly settled since: [[Open Knowledge Format]] standardises the frontmatter, and this vault now uses it.
