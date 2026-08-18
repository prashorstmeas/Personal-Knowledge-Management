---
type: synthesis
title: Agentic Knowledge Bases
description: "synthesis: the statelessness-to-curation spectrum and open questions"
tags:
  - llm
  - knowledge-management
stale_after: 2027-07-07
sources:
  - id: anthropic-context-engineering-2025
    title: Effective context engineering for AI agents (Anthropic engineering blog)
    resource: https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
  - id: memgpt-llm-operating-systems-2023
    title: "MemGPT: Towards LLMs as Operating Systems"
    resource: https://arxiv.org/abs/2310.08560
  - id: rag-seven-failure-points-2024
    title: Seven Failure Points When Engineering a Retrieval Augmented Generation System
    resource: https://arxiv.org/abs/2401.05856
generated:
  by: process:llm-wiki-ingest
  at: 2026-07-07T00:00:00Z
---

# Agentic Knowledge Bases

A synthesis page: what changes when the LLM stops being a *reader* of your knowledge base and becomes its *maintainer*. Draws on [[RAG]], [[LLM Memory]], [[Context Engineering]], and [[LLM Wiki]].

## A spectrum of statefulness

The three research threads in this cluster line up as points on one axis — how much the system *writes back*:

| | [[RAG]] | MemGPT / Letta | File-based memory | [[LLM Wiki]] |
|---|---|---|---|---|
| Writes back? | never | agent-private tiers | agent notes | curated public artifact |
| What accumulates | nothing | facts, summaries | task state, progress | interlinked synthesis |
| Who reads it | the LLM, at query time | the LLM | mostly the LLM | **the human, primarily** |
| Failure mode | seven failure points, per `raw/rag-seven-failure-points-2024.md` | retriever quality, lossy summarization | ad hoc structure drifts | maintenance discipline (mitigated by schema) |
| Cost model | infra per query | infra per session | near zero | near-zero maintenance, deliberate ingest |

Each step right trades query-time machinery for ingest-time work. RAG re-derives everything per question; MemGPT persists what one agent learned for itself (per `raw/memgpt-llm-operating-systems-2023.md`); agentic note-taking persists task state across context resets (per `raw/anthropic-context-engineering-2025.md`); the wiki compiles knowledge once into an artifact both parties can read, navigate via [[Bidirectional Links]], and version in git.

## What maintenance buys

The bookkeeping that kills human-maintained wikis is exactly what agents are good at (the core claim of [[LLM Wiki]]). Concretely, an agent-maintained artifact gets you:

- **Precompiled synthesis.** The cross-document connections that RAG must reconstruct per query (and fumbles — FP2/FP3/FP4) already exist as pages and links.
- **Contradiction handling.** RAG retrieves conflicting chunks and lets the generator sort it out; MemGPT can silently overwrite working context. A maintained wiki's ingest step *flags* contradictions as content — disagreement becomes a first-class, inspectable claim.
- **Compounding queries.** Durable answers get filed back as pages ([[LLM Wiki]]'s query operation), so exploration enriches the base rather than evaporating into chat history. This is the property no retrieval-only system has.
- **Lint as epistemic hygiene.** Orphan pages, stale claims, missing cross-references — health checks that human wiki gardeners burn out on, run on demand at near-zero cost.
- **Auditability.** Unlike MemGPT's pgvector tiers, every memory write is a human-readable diff. You can watch your knowledge base think.

## The convergence

It's notable that three very different actors landed on the same shape: Berkeley researchers formalized self-managed memory (MemGPT), Anthropic's production guidance recommends agents that maintain notes files and "build up knowledge bases over time" via a file-based memory tool, and Karpathy's gist has the agent maintain a full wiki. All three reject the same default — stateless retrieval — and all three converge on *the agent curates persistent, structured text*. The wiki variant is distinguished by making the human the primary reader, which is what turns agent memory into personal knowledge work.

The lineage is older than LLMs: [[Memex]] (1945) imagined a private store where associative trails matter as much as documents, and [[Zettelkasten]] practice showed that densely linked small notes compound — but both foundered on who does the maintenance. [[Evergreen Notes]] and modern [[Tools for Thought]] wrestle with the same burden. The agent is the missing maintainer.

## Open questions

- **Trust and drift.** When the agent writes hundreds of pages, errors compound too. Lint catches structural rot; what catches *semantic* rot? (Candidate answer: immutable raw sources make every claim re-derivable.)
- **Model dependence.** MemGPT's memory management collapsed with weaker models. Wiki maintenance quality presumably has the same cliff — untested.
- **Scale ceiling.** Index-file navigation works to ~hundreds of pages (per [[LLM Wiki]]); past that, does the wiki need its own [[RAG]] layer on top — retrieval over *compiled* knowledge rather than raw chunks? That hybrid may be the interesting endgame.
- **Multi-agent curation.** Parallel researchers writing disjoint clusters (as in this vault today) need merge discipline — the git analogy in [[LLM Wiki]] becomes literal. See [[Ideas]] for schema evolution.

## See also

- [[LLM Wiki]] — the pattern instantiated by this vault
- [[RAG]] — the stateless baseline and its failure points
- [[LLM Memory]] — the memory-systems view
- [[Context Engineering]] — why persistent artifacts beat bigger windows
- [[Open Knowledge Format]] — the interchange format, whose `verified` field answers the provenance question above
- [[Welcome]] — this vault, as a running experiment in the pattern
