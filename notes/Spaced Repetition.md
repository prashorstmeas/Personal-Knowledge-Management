---
type: concept
title: Spaced Repetition
description: Ebbinghaus to Anki to the mnemonic medium; memory as a tool for thought
tags:
  - memory
  - method
sources:
  - id: matuschak-nielsen-tools-for-thought
    title: How can we develop transformative tools for thought?
    resource: https://numinous.productions/ttft/
  - id: nielsen-augmenting-long-term-memory
    title: Augmenting Long-term Memory (Michael Nielsen)
    resource: https://augmentingcognition.com/ltm.html
generated:
  by: process:llm-wiki-ingest
  at: 2026-07-07T00:00:00Z
---

# Spaced Repetition

Spaced repetition is review scheduling built on the Ebbinghaus forgetting curve (1885): memory decays exponentially, but each successful recall flattens the curve, so reviews can be spaced at expanding intervals. Software like Anki automates the scheduling — and, as Michael Nielsen argues in "Augmenting Long-term Memory," this makes memory "a choice rather than chance": you can simply decide to remember something (per `raw/nielsen-augmenting-long-term-memory.md`).

## Why it counts as a tool for thought

The economics are startling: Nielsen estimates a single card costs **4–7 minutes of total review time over twenty years** of retention — roughly 20x cheaper than naive weekly review. At that price, "what should I remember?" becomes a serious design question. And memory is not rote-learning trivia: citing Herbert Simon's chess research (masters recognize 25,000–100,000 memorized chunks), Nielsen argues chunks in memory act "somewhat like an effective boost to a person's IQ in that domain." Matuschak and Nielsen's [[Tools for Thought]] essay makes the same point: "conceptual mastery is actually enabled by a mastery of details" (per `raw/matuschak-nielsen-tools-for-thought.md`).

## The mnemonic medium

Their Quantum Country prototype embeds spaced-repetition prompts directly *inside* an essay, so remembering what you read becomes a property of the medium rather than a separate chore. Early data: users retained material with ~95 minutes of review on a 4-hour essay, and 100% of on-schedule reviewers held or improved their accuracy. They warn, though, that "good memory system = spaced repetition" is false and "actively unhelpful" — the medium also leans on elaborative encoding, dual coding, and the network structure of knowledge.

## Relation to note-taking

Prompt-writing and note-writing turn out to be the same craft:

- **Atomicity** — one idea per card, one concept per note (compare [[Evergreen Notes]]).
- **No orphans** — isolated cards fade, just as unlinked notes die; both systems want dense connection (compare [[Bidirectional Links]] and [[Zettelkasten]]).
- **Make them yourself** — writing your own cards forces elaborative encoding, just as writing notes in your own words forces understanding.

The two practices split on what they optimize: spaced repetition guarantees *retention* of settled knowledge, while [[Evergreen Notes]] develop *new* thinking. Nielsen's practical advice bridges them — Ankify in service of a creative project, not as speculative stockpiling.

Nielsen's design credo applies to this whole space, including experiments like the [[LLM Wiki]]: "If designers waited until all evidence was in, no-one would ever design anything."
