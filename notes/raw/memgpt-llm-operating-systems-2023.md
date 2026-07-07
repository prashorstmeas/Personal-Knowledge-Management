Source: https://arxiv.org/abs/2310.08560

# MemGPT: Towards LLMs as Operating Systems

- **Authors:** Charles Packer, Sarah Wooders, Kevin Lin, Vivian Fang, Shishir G. Patil, Ion Stoica, Joseph E. Gonzalez (UC Berkeley)
- **Venue:** arXiv 2310.08560 (v1 2023-10-12, v2 2024-02-12)
- The MemGPT design pattern later became the foundation of the open-source **Letta** agent framework (MemGPT became part of Letta in September 2024).
- Captured 2026-07-07 from the arXiv abstract page and the ar5iv HTML full text.

## Abstract (summary)

LLMs are limited by restricted context windows. The paper proposes **virtual context management**, "a technique drawing inspiration from hierarchical memory systems in traditional operating systems which provide the illusion of an extended virtual memory via paging between physical memory and disk." The system, MemGPT, "intelligently manages different memory tiers in order to effectively provide extended context within the LLM's limited context window, and utilizes interrupts to manage control flow between itself and the user." Demonstrated in two domains: document analysis beyond the native context window, and conversational agents capable of "remembering, reflecting, and evolving dynamically through long-term interactions with their users." Code and data released publicly.

## Memory hierarchy

Two primary tiers:

**Main context** (analogous to RAM) — the prompt tokens directly visible during inference, divided into three contiguous sections:
- **System instructions** — read-only; control flow information and memory-management instructions.
- **Working context** — a fixed-size read/write block storing user preferences, agent persona, and key facts.
- **FIFO queue** — rolling message history: user–agent exchanges, system messages, function inputs/outputs.

**External context** (analogous to disk) — information held outside the context window, in two databases:
- **Recall storage** — a message database keeping the full conversation history indefinitely.
- **Archival storage** — a read/write database for arbitrary-length text objects.

## Operational mechanisms

- **Queue manager:** at ~70% context capacity (the "warning token count") a memory-pressure warning is inserted; at 100% (the "flush token count") the queue is evicted (typically 50% of context) and a recursive summary of the evicted messages is generated. Evicted messages persist in recall storage.
- **Self-directed memory editing:** the LLM's completion tokens are interpreted as function calls by a function executor. Instructions guide the LLM to "decide when to move items between contexts" and "modify its main context to better reflect its evolving understanding" — writing key facts to working context or archival storage, and retrieving out-of-context data on demand.
- **Control flow:** events trigger inference cycles — user messages, system messages (capacity warnings), user interactions (document uploads, login alerts), and scheduled timed events allowing unprompted autonomous operation.
- **Function chaining:** a `request_heartbeat=true` flag lets the agent execute sequences of function calls before returning control to the user, enabling multi-hop retrieval.
- **Implementation:** PostgreSQL with pgvector, HNSW indexing for sub-second approximate vector search; retrieval results are paginated to avoid overflowing context; generated function calls are validated and parsed with error feedback loops.

## Evaluation

**Conversational agents:**
- **Deep Memory Retrieval (DMR):** the agent must answer questions referencing prior conversation sessions. With GPT-4: baseline 32.1% accuracy / 0.296 ROUGE-L; MemGPT 92.5% accuracy / 0.814 ROUGE-L.
- **Conversation opener task:** crafting opening messages from accumulated user knowledge; MemGPT matched or exceeded human-written openers (0.868 vs 0.800 human baseline on SIM-1 cosine similarity).

**Document analysis:**
- **Multi-document QA** (NaturalQuestions-Open, 50 sampled Wikipedia questions, LLM-judged): MemGPT maintained performance as document count grew, while truncation-based baselines degraded as compression increased.
- **Nested key-value retrieval** (synthetic multi-hop UUID lookups, nesting levels 0–4): GPT-4 baseline fell to 0% accuracy by 3–4 nesting levels; MemGPT with GPT-4 maintained performance across all levels.

## Limitations

1. **Retriever dependency:** performance is bounded by the quality of the underlying embedding-based retriever; when golden documents fell outside top-ranked results, effectiveness dropped.
2. **Model capability variance:** GPT-3.5 showed degraded function-calling ability; GPT-4 performed substantially better.
3. **Premature retrieval termination:** the agent sometimes stopped paginating through results before exhausting the retriever database.
4. **Context awareness required:** effectiveness depends on the LLM being explicitly warned about token constraints and on pagination-conscious retrieval design.
