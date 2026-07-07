Source: https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents

# Effective context engineering for AI agents (Anthropic engineering blog)

- **Publisher:** Anthropic Applied AI team, engineering blog (2025).
- Captured 2026-07-07 via web fetch of the post.

## Context engineering vs prompt engineering

Prompt engineering is "writing and organizing LLM instructions for optimal outcomes." Context engineering is broader: "the set of strategies for curating and maintaining the optimal set of tokens (information) during LLM inference, including all the other information that may land there outside of the prompts." Prompt engineering is a discrete authoring task; context engineering is **iterative** — "the curation phase happens each time we decide what to pass to the model" — and spans "the entire context state (system instructions, tools, Model Context Protocol, external data, message history, etc.)" across multi-turn agent interactions.

## Context is a finite resource

- **Context rot:** "as the number of tokens in the context window increases, the model's ability to accurately recall information from that context decreases." Observed across all models.
- **Attention budget:** transformer attention creates "n² pairwise relationships for n tokens"; as context lengthens, the model's capacity to manage these relationships "gets stretched thin." Training data also skews toward shorter sequences, so models have less experience with long-range dependencies.
- Consequence: treat "context as a finite resource with diminishing marginal returns."

## Composing effective context

- **System prompts:** aim for "specific enough to guide behavior effectively, yet flexible enough to provide the model with strong heuristics." Avoid brittle hardcoded logic and vague guidance that "falsely assumes shared context." Organize with distinct sections (background information, instructions, tool guidance, output format). Target "the minimal set of information that fully outlines your expected behavior" — minimal conceptually, not necessarily short.
- **Tools:** should be "self-contained, robust to error, and extremely clear with respect to their intended use." A common failure is "bloated tool sets that cover too much functionality or lead to ambiguous decision points about which tool to use." Test: "If a human engineer can't definitively say which tool should be used in a given situation, an AI agent can't be expected to do better."
- **Examples:** curate "a set of diverse, canonical examples" rather than exhaustive edge cases — "examples are the 'pictures' worth a thousand words."

## Just-in-time context retrieval

Agentic designs increasingly favor dynamic retrieval over pre-computed (embedding-indexed) context. Agents maintain "lightweight identifiers (file paths, stored queries, web links, etc.) and use these references to dynamically load data into context at runtime using tools."

This mirrors human cognition: "we generally don't memorize entire corpuses of information, but rather introduce external organization and indexing systems like file systems, inboxes, and bookmarks to retrieve relevant information on demand." Metadata in file systems — naming conventions, folder structure, timestamps — itself carries signal. This enables **progressive disclosure**: agents "incrementally discover relevant context through exploration." Trade-off: runtime exploration is slower than pre-computed retrieval but reduces context pollution.

Hybrid approaches work well: retrieve some data upfront, then let the agent "pursue further autonomous exploration at its discretion." Claude Code is the given example — CLAUDE.md files are dropped into context upfront, while glob/grep primitives enable just-in-time retrieval.

## Long-horizon techniques

**Compaction.** When a conversation nears the context window limit, summarize its contents and reinitiate a new context window with the summary — "distill the contents of a context window in a high-fidelity manner, enabling the agent to continue with minimal performance degradation." Caution against "overly aggressive compaction" that loses "subtle but critical context whose importance only becomes apparent later"; first maximize recall, then iterate for precision. Clearing already-processed tool results is one of the "lightest touch forms of compaction."

**Structured note-taking / agentic memory.** The agent "regularly writes notes persisted to memory outside of the context window" — e.g., Claude Code maintaining a to-do list, or a custom agent maintaining a NOTES.md. This "provides persistent memory with minimal overhead" and lets agents "track progress across complex tasks, maintaining critical context and dependencies that would otherwise be lost across dozens of tool calls."

Example: **Claude playing Pokémon.** Without any prompting about memory structure, the agent "maintains precise tallies across thousands of game steps," "develops maps of explored regions," remembers which achievements it has unlocked, and keeps strategic combat notes. After context resets it reads its own notes and continues multi-hour sequences coherently — "long-horizon strategies that would be impossible when keeping all the information in the LLM's context window alone."

Anthropic released a **memory tool** (public beta on the Claude Developer Platform) — a file-based system letting agents "build up knowledge bases over time, maintain project state across sessions, and reference previous work without keeping everything in context."

**Multi-agent architectures.** Specialized sub-agents handle focused tasks with clean context windows and return condensed summaries to a coordinator: "the detailed search context remains isolated within sub-agents, while the lead agent focuses on synthesizing and analyzing the results."

**Choosing between them:** compaction suits tasks with extensive back-and-forth; note-taking excels in iterative development with clear milestones; multi-agent architectures suit complex research requiring parallel exploration.

## Guiding principle

Across all techniques: find "the smallest set of high-signal tokens that maximize the likelihood of some desired outcome." Even as models grow more autonomous, treating "context as a precious, finite resource" remains central.
