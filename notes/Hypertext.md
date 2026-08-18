---
type: concept
title: Hypertext
description: Nelson's coinage, the 1945–1995 timeline, what the Web dropped and wikis recovered
tags:
  - history
  - tools
sources:
  - id: reisman-legacy-of-ted-nelson
    title: '"As We Will Think" — The Legacy of Ted Nelson, Original Visionary of the Web (Richard Reisman, Medium)'
    resource: https://rreisman.medium.com/as-we-will-think-the-legacy-of-ted-nelson-original-visionary-of-the-web-f4f69a60bd6
  - id: wikipedia-history-of-hypertext
    title: History of hypertext (Wikipedia)
    resource: https://en.wikipedia.org/wiki/History_of_hypertext
generated:
  by: process:llm-wiki-ingest
  at: 2026-07-07T00:00:00Z
---

# Hypertext

Hypertext is non-sequential writing — text as a network of linked pieces rather than a single linear stream. The word was coined by [[Ted Nelson]] around 1963 (first published use 1965), but the idea's canonical origin is [[Vannevar Bush]]'s [[Memex]] and its associative trails (1945). This page tracks the lineage; timeline per `raw/wikipedia-history-of-hypertext.md`.

## Timeline

- **Pre-digital**: branching and annotation structures in the Talmud and epic literature; Paul Otlet's electrically "telescoping" links (1934); Borges's "The Garden of Forking Paths" (1941).
- **1945** — Bush's "As We May Think" proposes the [[Memex]] and trails.
- **1962–68** — [[Douglas Engelbart]] builds NLS at SRI, guided by his 1962 augmentation framework; demonstrated December 1968 in the "Mother of All Demos" (working links, plus the mouse, windows, collaborative editing).
- **1963–65** — Nelson coins "hypertext" and "hypermedia"; begins Project Xanadu.
- **1967–68** — Nelson and Andries van Dam build HES at Brown, the first hypertext system novices could use on commercial equipment; van Dam's team follows with FRESS, whose 1976 poetry-class deployment is arguably the first online scholarly community.
- **1970s–80s** — ZOG at CMU (1972, the card model), NoteCards at Xerox PARC, TIES (1983), Intermedia (1984), Apple's HyperCard (1987, hypermedia on every Mac), first ACM Hypertext conference (1987).
- **1990–93** — Tim Berners-Lee's World Wide Web at CERN (proposed with Cailliau, November 1990), then Lynx (1992) and NCSA Mosaic (1993); web servers grow from ~500 to 10,000+ in a year.

## How the Web diverged from the vision

The Web won by being radically simpler than its predecessors, and the simplification cut features that earlier systems considered essential (per `raw/wikipedia-history-of-hypertext.md` and `raw/reisman-legacy-of-ted-nelson.md`):

- **Editing** — NLS and FRESS let you edit what you were reading; the browser began read-only.
- **Backlinks / two-way links** — Web links are one-way; a page cannot see what points at it. See [[Bidirectional Links]] for what was lost.
- **Non-breaking links** — Xanadu promised permanent links; the Web gave us the 404.
- **Transclusion** — inclusion by live reference, keeping quoted material connected to its source; the Web offers copy-paste.
- **Typed links and source tracking** — links carrying meaning and provenance.

[[Ted Nelson]]'s verdict is that the Web simulates paper under glass rather than realizing what digital documents could be. The counterpoint: expedient simplicity is *why* it shipped and scaled where Xanadu never did.

## Recovering the lost features

Ward Cunningham's first wiki (1995) added easy editing, backlinks, and source tracking back on top of Web transport. Modern tools-for-thought — [[Zettelkasten]]-style vaults, this app's `[[links]]` with computed backlinks ([[Bidirectional Links]]) — are another partial recovery, at personal scale. And [[LLM Wiki]] revives the memex's *trail-maintenance* problem with a new answer: let the LLM be Bush's trail blazer.
