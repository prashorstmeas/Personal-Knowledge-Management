---
type: concept
title: RAG
description: retrieval-augmented generation, its seven failure points, and where it still wins
tags:
  - llm
  - retrieval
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

# RAG

**Retrieval-Augmented Generation** — the default architecture for pointing an LLM at a document collection: chunk the documents, embed the chunks, retrieve the most relevant ones at query time, and generate an answer grounded in them. NotebookLM, ChatGPT file uploads, and most "chat with your docs" products work this way. It reduces hallucination and gives source attribution, but it is a *query-time* pattern: the system rediscovers everything from scratch on every question, and nothing accumulates (the critique that motivates the [[LLM Wiki]]).

## Where RAG breaks: the seven failure points

Barnett et al. studied three production RAG systems (research literature, university tutoring, biomedical QA over 4,017 documents) and catalogued seven distinct failure points along the pipeline (per `raw/rag-seven-failure-points-2024.md`):

1. **Missing content** — the answer isn't in the corpus, but the system answers anyway instead of admitting the gap.
2. **Missed the top-ranked documents** — the answer is in the corpus but falls below the top-K retrieval cutoff.
3. **Not in context** — retrieved documents don't survive consolidation into the context window.
4. **Not extracted** — the answer is in context, but noise or contradictions keep the LLM from pulling it out.
5. **Wrong format** — formatting instructions ignored.
6. **Incorrect specificity** — answer at the wrong level of detail.
7. **Incomplete** — correct but missing information that was available in context.

Note that four of the seven (1–4) are about *getting the right information in front of the model* — the retrieval half, not the generation half. This is exactly the half that a maintained knowledge artifact ([[Agentic Knowledge Bases]]) tries to eliminate: if cross-references and syntheses are precompiled, there is less to retrieve and less to miss.

Two sobering meta-findings: "validation of a RAG system is only feasible during operation," and "the robustness of a RAG system evolves rather than designed in at the start." A RAG pipeline has many coupled knobs — chunk size, embedding model, retrieval strategy, consolidation, context size, prompts — that must be calibrated together and re-calibrated as real queries arrive.

## Why the limits bite hardest for personal knowledge bases

- **No accumulation.** A question requiring synthesis across five documents forces the LLM to re-find and re-piece the fragments every time; the synthesis evaporates after the answer. For a personal corpus you interrogate for months, this is pure waste — the [[LLM Wiki]] files syntheses back as pages instead.
- **Chunking destroys structure.** Personal notes are small, dense, and heavily cross-referential; slicing them into embedding-sized chunks discards the link structure ([[Bidirectional Links]]) that carries much of the meaning.
- **Contradictions go unflagged.** RAG retrieves whatever matches; it has no mechanism for noticing that a new source contradicts an old claim. FP4 ("not extracted") is often *caused* by contradictory context. A maintained wiki flags contradictions at ingest time instead.
- **Infrastructure overhead.** Embedding pipelines, vector stores, and re-ranking are heavy machinery for a corpus of hundreds of notes. Per [[LLM Wiki]], an index file plus grep covers ~100 sources / hundreds of pages — and per `raw/anthropic-context-engineering-2025.md`, agentic just-in-time search over files is increasingly preferred over pre-computed embeddings anyway (see [[Context Engineering]]).

## Where RAG still wins

Fairness demands the converse: at large scale (millions of documents), for ever-fresh data, or for one-shot corpora you'll query once and discard, compiling a wiki is wasted effort and RAG's statelessness is a feature. Even [[LLM Memory]] systems like MemGPT use embedding-based retrieval internally for their archival tier — and inherit its weaknesses (retriever quality was MemGPT's main limitation, per `raw/memgpt-llm-operating-systems-2023.md`). The two patterns are complements, not rivals: RAG for finding, a maintained artifact for knowing.

## See also

- [[LLM Wiki]] — the pattern this vault follows, defined in opposition to query-time RAG
- [[LLM Memory]] — memory hierarchies as another response to the context-window limit
- [[Context Engineering]] — just-in-time retrieval as the agentic alternative to embedding search
- [[Agentic Knowledge Bases]] — the synthesis: where RAG, memory, and wikis sit on one spectrum
- [[Memex]], [[Zettelkasten]] — pre-LLM visions of knowledge stores where connections, not retrieval, carry the value
