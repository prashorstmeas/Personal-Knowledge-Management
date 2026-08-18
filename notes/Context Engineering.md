---
type: concept
title: Context Engineering
description: attention budgets, just-in-time retrieval; this vault's layout as a context-engineering artifact
tags:
  - llm
  - context
stale_after: 2027-07-07
sources:
  - id: anthropic-context-engineering-2025
    title: Effective context engineering for AI agents (Anthropic engineering blog)
    resource: https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
generated:
  by: process:llm-wiki-ingest
  at: 2026-07-07T00:00:00Z
---

# Context Engineering

**Context engineering** is "the set of strategies for curating and maintaining the optimal set of tokens (information) during LLM inference" — the successor discipline to prompt engineering, per `raw/anthropic-context-engineering-2025.md`. Where prompt engineering writes instructions once, context engineering is iterative: every agent turn re-decides what deserves space in the window. It is the theory under which the [[LLM Wiki]]'s mechanics (index, log, small pages) make sense.

## Context is finite and degrades

- **Context rot:** "as the number of tokens in the context window increases, the model's ability to accurately recall information from that context decreases" — observed across all models.
- **Why:** transformer attention computes n² pairwise relationships; long contexts stretch the attention budget thin, and training data skews short, so models have less practice with long-range dependencies.
- **Governing principle:** find "the smallest set of high-signal tokens that maximize the likelihood of some desired outcome."

This is why [[LLM Memory]] exists at all: if stuffing everything into a huge window worked, external memory would be unnecessary.

## Just-in-time retrieval over pre-computed embeddings

The post's most consequential claim for personal knowledge work: agentic systems are moving away from embedding-index retrieval ([[RAG]]) toward **just-in-time context** — the agent keeps "lightweight identifiers (file paths, stored queries, web links, etc.)" and loads data with tools as needed. The analogy is human: "we generally don't memorize entire corpuses of information, but rather introduce external organization and indexing systems like file systems, inboxes, and bookmarks."

Two details map directly onto this vault:

- **Metadata is signal.** File names, folder structure, timestamps guide the agent before it reads a byte. Here: kebab-case raw filenames, page titles as filenames, the `## [date] op | Title` log format.
- **Progressive disclosure.** Agents "incrementally discover relevant context through exploration" — read the index, follow a link, drill in. The [[LLM Wiki]] query operation (read Index.md first, then drill into pages) *is* progressive disclosure; [[Bidirectional Links]] are the trails it follows.

The recommended hybrid — some context upfront, autonomous exploration after — is exactly Claude Code's CLAUDE.md + grep pattern, which is also this repo's schema layer.

## Long-horizon techniques

Three techniques for work that outlives a context window:

1. **Compaction** — summarize a near-full conversation and restart with the summary. High recall first, precision later; losing "subtle but critical context whose importance only becomes apparent later" is the failure mode. This is what MemGPT automates with its queue manager and recursive summaries (see [[LLM Memory]]).
2. **Structured note-taking / agentic memory** — persist notes outside the window and re-read them after resets (the Claude-plays-Pokémon example; Anthropic's file-based memory tool). The wiki is this technique made durable, human-readable, and curated — see [[Agentic Knowledge Bases]].
3. **Multi-agent architectures** — sub-agents explore with clean windows and return condensed summaries; "the detailed search context remains isolated within sub-agents."

Selection heuristic: compaction for long back-and-forth, note-taking for iterative work with milestones, multi-agent for parallel research.

## Reading this vault as a context-engineering artifact

- **Index.md** = a curated, always-current table of lightweight identifiers — the just-in-time entry point that replaces an embedding index up to ~100 sources (per [[LLM Wiki]]).
- **Log.md** = greppable episodic memory: `grep "^## \[" Log.md | tail -5` recovers recent state without loading history into context.
- **Many small pages** (per the CLAUDE.md schema) = progressive disclosure units: each link followed costs little; a monolithic page would spend the attention budget wastefully.
- **Raw sources kept out of the app's note list** = context isolation for the human, mirroring what sub-agents do for the model.

## See also

- [[LLM Memory]] — what lives outside the window
- [[RAG]] — the pre-computed-retrieval approach this discipline is displacing for agents
- [[Agentic Knowledge Bases]] — note-taking scaled into a maintained knowledge system
- [[LLM Wiki]] — the pattern; this page explains why its file layout works
