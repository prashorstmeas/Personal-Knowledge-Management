Source: https://augmentingcognition.com/ltm.html

# Augmenting Long-term Memory (Michael Nielsen)

Captured 2026-07-07. Nielsen's 2018 essay on using Anki and spaced repetition as a system for personal memory — the essay that reframed spaced repetition from an exam-cramming trick into a general tool for thought. Structured capture preserving key claims.

## Central claim

**Anki makes memory a choice rather than an accident of chance.** With spaced-repetition scheduling, memorization becomes a deliberate, manageable practice: you can decide to remember something and be confident it will stay retained long-term with minimal daily effort.

## The Ebbinghaus foundation

Hermann Ebbinghaus (1885) documented that memory decays along an exponential "forgetting curve." Each successful recall flattens the curve — after a review, the memory decays more slowly, so review intervals can expand. Anki's algorithm exploits this by gradually increasing the time between reviews of each card.

## Learning an unfamiliar field: the AlphaGo example

Nielsen used Anki to get inside a field he knew little about (deep reinforcement learning), in order to write about AlphaGo:

1. **Initial shallow passes** over the AlphaGo paper and related material: extract basic facts and terminology from abstracts, figures, conclusions (5–20 questions per paper).
2. **Deep reads** once background knowledge accumulated: thorough comprehension passes generating more questions.
3. **Payoff**: a year later he could rapidly understand follow-up papers despite minimal intervening contact with the field.

Total cost: "a few days of my time, spread over a few weeks," yielding durable understanding of a key paper in the field.

## Patterns for effective use

- **Make cards atomic**: break questions down to a single idea. His Unix soft-link example: one confusing compound question, split into two atomic ones, went from routine failure to consistent success.
- **Avoid orphan questions**: isolated questions disconnected from the rest of your knowledge fade quickly; he suggests a quota (e.g. at least 3–5 questions per paper read) so questions form a contextual network.
- **Understand first, Ankify second**; and "it's better to find a way to use Anki as part of some creative project" than to stockpile knowledge speculatively.
- **Use one big deck**, not many topical decks — merging enables unexpected cross-domain connections.
- **Construct cards yourself**: making your own cards (not using shared decks) forces the elaborative encoding that memory formation depends on.

## Memory is central to cognition

Drawing on Herbert Simon's chess research: masters recognize roughly 25,000–100,000 memorized "chunks" — pattern combinations — and therefore literally perceive positions differently than novices. "Having more chunks memorized in some domain is somewhat like an effective boost to a person's IQ in that domain." Memory of fundamentals is often "the single largest barrier to understanding."

## The striking cost estimate

A single card costs roughly **4–7 minutes of total review time over 20 years** of retention (initial reviews at ~1 and ~10 minutes, intervals expanding ~2.4x per successful review, eventually averaging over a year, with occasional failures resetting the schedule). Compared to reviewing a flashcard weekly (2+ hours per card over the same span), that is roughly a **20-fold efficiency gain** — cheap enough that "what do I want to remember?" becomes a serious design question about one's own mind.

## Design philosophy

Nielsen critiques waiting for cognitive science to settle everything: "If designers waited until all evidence was in, no-one would ever design anything." He advocates bold design informed but not constrained by science — a feedback loop where design choices suggest research questions, which improve understanding, which enables better design. Human cognitive augmentation needs its own design discipline, distinct from both cognitive science and cautious HCI practice.
