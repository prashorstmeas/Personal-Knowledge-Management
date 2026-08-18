---
type: concept
title: LLM Memory
description: taxonomy of persistent-memory approaches; where the LLM Wiki sits
tags:
  - llm
  - memory
stale_after: 2027-07-07
sources:
  - id: anthropic-context-engineering-2025
    title: Effective context engineering for AI agents (Anthropic engineering blog)
    resource: https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
  - id: memgpt-llm-operating-systems-2023
    title: "MemGPT: Towards LLMs as Operating Systems"
    resource: https://arxiv.org/abs/2310.08560
generated:
  by: process:llm-wiki-ingest
  at: 2026-07-07T00:00:00Z
---

# LLM Memory

LLMs are stateless: everything they "know" beyond their weights must fit in a finite context window, and it vanishes when the session ends. Every approach to persistent LLM knowledge is some answer to the question *where does information live when it's not in context, and who decides what comes back in?* This page maps the main answers and locates the [[LLM Wiki]] among them.

## The constraint

The context window is not just finite but *degrading*: per `raw/anthropic-context-engineering-2025.md`, "as the number of tokens in the context window increases, the model's ability to accurately recall information from that context decreases" (context rot), because attention spreads an n² token-pair budget ever thinner. So even long-context models need memory *outside* the window — context is "a finite resource with diminishing marginal returns" (see [[Context Engineering]]).

## Approaches

### Query-time retrieval ([[RAG]])
Memory lives in an embedding index over raw documents; a retriever decides what re-enters context. Nothing is ever written back — the system has recall but no learning. See [[RAG]] for its seven failure points.

### OS-style memory hierarchies (MemGPT)
MemGPT (Packer et al., Berkeley 2023 — per `raw/memgpt-llm-operating-systems-2023.md`) treats the LLM like a process on a memory-constrained OS and gives it **virtual context management**: paging between a "main context" (RAM: system instructions, a read/write *working context*, and a FIFO message queue) and "external context" (disk: *recall storage* for full conversation history, *archival storage* for arbitrary text).

The crucial move: **the LLM manages its own memory via function calls.** It is instructed to "decide when to move items between contexts" and to "modify its main context to better reflect its evolving understanding" — writing key facts to working context before they scroll out of the queue, searching archival storage when it needs old material. A queue manager warns it at ~70% capacity and force-evicts (with recursive summarization) at 100%.

Results are striking: on deep memory retrieval across conversation sessions, MemGPT with GPT-4 scored 92.5% accuracy vs 32.1% for the baseline. The pattern lives on as the Letta agent framework. Limitations: memory quality is bounded by the embedding retriever it uses internally, and weaker models manage memory poorly (GPT-3.5's function calling degraded badly).

### File-based agentic memory
Per `raw/anthropic-context-engineering-2025.md`, the lighter-weight production pattern is **structured note-taking**: the agent "regularly writes notes persisted to memory outside of the context window" — a NOTES.md, a to-do list, a directory of files. Claude playing Pokémon maintained tallies across thousands of game steps, drew maps of explored regions, and after context resets read its own notes and carried on — unprompted about memory structure. Anthropic productized this as a file-based memory tool letting agents "build up knowledge bases over time, maintain project state across sessions, and reference previous work without keeping everything in context."

### The wiki as memory ([[LLM Wiki]])
The wiki pattern is file-based agentic memory taken to its logical conclusion — and pointed at the *human* as much as the agent:

| | MemGPT-style | File-based notes | LLM Wiki |
|---|---|---|---|
| Storage | databases (pgvector) | flat files | interlinked markdown pages |
| Readable by human? | not really | somewhat | **primary design goal** |
| Structure | fixed tiers | ad hoc | schema-governed (CLAUDE.md), [[Bidirectional Links]] |
| Retrieval | embedding search | file reads | index + links + grep |
| Maintenance | overwrite/append | append | **ingest, cross-reference, lint** |

What the wiki adds over a memory scratchpad is *curation as a first-class operation*: contradictions are flagged rather than overwritten, an Index and Log make the memory navigable and auditable, and git gives version history. What it gives up is automaticity — MemGPT manages memory mid-conversation on its own; the wiki's operations run when invoked.

## Open questions

- MemGPT shows self-directed memory editing depends heavily on model capability. Does wiki maintenance quality degrade the same way with weaker models?
- MemGPT's recursive summarization loses fidelity by design; the wiki keeps raw sources immutable and re-derivable. Is there a hybrid — session memory MemGPT-style, durable knowledge wiki-style? (Filed under [[Ideas]] territory.)

## See also

- [[Agentic Knowledge Bases]] — the spectrum these approaches form
- [[Context Engineering]] — managing what's *in* the window; memory manages what's outside it
- [[RAG]] — retrieval without writeback
- [[Memex]] — the 1945 vision of an external memory with associative trails
