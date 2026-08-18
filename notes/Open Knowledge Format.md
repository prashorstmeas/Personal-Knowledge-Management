---
type: concept
title: Open Knowledge Format
description: Google Cloud's markdown+YAML spec for agent-readable knowledge; the format this vault stores its metadata in
tags:
  - llm
  - knowledge-management
  - standards
stale_after: 2027-08-18
sources:
  - id: okf-spec
    title: Open Knowledge Format specification (v0.2)
    resource: https://github.com/GoogleCloudPlatform/knowledge-catalog/blob/main/okf/SPEC.md
  - id: okf-announcement
    title: How the Open Knowledge Format can improve data sharing (Google Cloud blog)
    resource: https://cloud.google.com/blog/products/data-analytics/how-the-open-knowledge-format-can-improve-data-sharing
generated:
  by: process:llm-wiki-query
  at: 2026-08-18T00:00:00Z
---

# Open Knowledge Format

The **Open Knowledge Format** (OKF) is an open specification published by Google Cloud on 12 June 2026 for representing curated knowledge as a directory of markdown files with YAML frontmatter. Google's own framing is that it *formalises the LLM-wiki pattern* — which makes it a direct descendant of the idea this vault was built on ([[LLM Wiki]]).

## The shape of it

A bundle is a directory tree. Conformance requires exactly three things:

1. every non-reserved `.md` file has valid YAML frontmatter;
2. every frontmatter block has a non-empty `type`;
3. the reserved filenames `index.md` and `log.md`, when present, follow their defined structures.

Everything else is optional and producer-defined. The specified fields cluster into families:

| Family | Fields | Purpose |
|---|---|---|
| Identity | `type`, `title`, `description`, `resource`, `tags` | what this page is |
| Provenance | `generated`, `verified`, `sources` | who made it and from what |
| Lifecycle | `status`, `stale_after` | whether to still believe it |

Actors in `generated`/`verified` are written `<producer>/<version>`, `human:<id>` or `process:<id>`. From `verified` a consumer derives a **trust tier**: absent is *unverified*, machine actors only is *machine-confirmed*, and any `human:` entry makes it *human-reviewed*. That is the spec's sharpest idea — it makes "has a person actually checked this?" a queryable property rather than a matter of faith.

Pages link to each other with ordinary markdown links, absolute from the bundle root (`[customers](/tables/customers.md)`). The link graph, not the directory tree, is the real structure — the same bet [[Bidirectional Links]] makes.

## Why it is permissive on purpose

Consumers **must not** reject a bundle for missing optional fields, unknown `type` values, unrecognised keys, broken links, or absent `index.md` files. This is what separates OKF from the heavyweight knowledge-representation formats it might otherwise be compared to: there is no schema registry, no central authority, no SDK. The cost of adoption is one YAML key.

That permissiveness is also the honest critique of it. A format whose only requirement is `type` guarantees very little about two bundles being mutually intelligible — it standardises the *envelope*, not the vocabulary. Interoperability still depends on producers converging on types and field meanings, which the spec explicitly declines to mandate.

## Where this vault stands

This vault stores OKF frontmatter on every page and keeps two deliberate divergences:

- **`[[wiki links]]` instead of markdown links.** The whole app is built on them — backlinks, link rewriting on rename, click-to-create. Giving them up to satisfy a link syntax would trade a working mechanism for a paper conformance win.
- **`Index.md` and `Log.md`, capitalised.** The filename *is* the note title here, so lowercase reserved names would fight the app's core convention.

Both are reconciled by generating a conformant bundle on demand rather than deforming the vault: `npm run export:okf` rewrites links, normalises the reserved filenames, files pages by type, and copies the raw sources in with generated frontmatter. The vault keeps its ergonomics; the bundle is the interchange artifact.

## Connections

- It is the standardised form of the pattern in [[LLM Wiki]]: immutable raw sources, an LLM-maintained wiki over them, an index and a log.
- Its provenance fields answer a question [[Agentic Knowledge Bases]] raises but leaves open — how a reader tells LLM-generated synthesis from human-checked fact. `verified` is a concrete answer.
- `description` and per-directory `index.md` files are progressive disclosure, the same attention-budget argument as [[Context Engineering]]: give the agent a cheap catalog first, let it drill in only where needed.
- Unlike [[RAG]], nothing here is an embedding or a retrieval pipeline. OKF is a storage and interchange convention; what reads the bundle is left entirely open.
