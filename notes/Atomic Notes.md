---
type: concept
title: Atomic Notes
description: why note size must match the unit of linking
tags:
  - note-taking
  - method
sources:
  - id: luhmann-communicating-with-slip-boxes
    title: Communicating with Slip Boxes
    resource: https://luhmann.surge.sh/communicating-with-slip-boxes
  - id: schmidt-luhmanns-card-index-fabrication-of-serendipity
    title: "Niklas Luhmann's Card Index: The Fabrication of Serendipity"
    resource: https://sociologica.unibo.it/article/view/8350
  - id: zettelkasten-de-introduction
    title: Introduction to the Zettelkasten Method
    resource: https://zettelkasten.de/introduction/
generated:
  by: process:llm-wiki-ingest
  at: 2026-07-07T00:00:00Z
---

# Atomic Notes

The **principle of atomicity**: aim for one knowledge building block — one thought — per note. It is one of the three defining traits of a [[Zettelkasten]] (hypertextual, atomic, personal), per `raw/zettelkasten-de-introduction.md`, which frames it as "a guiding compass, not a rigid law."

## Why atomicity

Atomicity exists to serve linking. A link can only point at an *address*, so whatever lives at one address is the smallest thing you can reference:

- A book has addresses (chapters, pages), but these are **coordinates, not thoughts** — a thought might span the whole book, and no single reference can grab it. Wikipedia has the same limitation: you can link to articles and sections, not to individual thoughts. "Wikipedia is not a thinking tool but a tool for information retrieval" (per `raw/zettelkasten-de-introduction.md`).
- If each note holds exactly one thought, then links between notes become links between *thoughts*, and the collection becomes a web of thoughts rather than a pile of documents. "Your thinking operates in units of thought"; the note size should match the unit you want to compose with — atoms you build molecules from.

[[Niklas Luhmann]]'s slips embodied this physically: A6 cards, written on one side only, each individually addressed by a [[Folgezettel]] number so any single idea could be referenced, branched from, or linked to (per `raw/schmidt-luhmanns-card-index-fabrication-of-serendipity.md`).

## Corollaries in practice

- **Own words.** The body of an atomic note should be your own formulation, not a paste — rewriting is what turns information into knowledge and improves recall.
- **Knowledge over information.** Add context and relevance; bare facts are "dead" until related to something.
- **Don't over-polish up front.** Luhmann deliberately did *not* develop an idea to maximum sophistication before filing it — a note's usefulness "could only be made in relating it to the other notes," often years later (per `raw/schmidt-luhmanns-card-index-fabrication-of-serendipity.md`). Atomic does not mean finished.
- **An unlinked atom is a lost atom.** Luhmann: "Every note is only an element which receives its quality only from the network of links and back-links within the system. A note that is not connected to this network will get lost in the card file" (per `raw/luhmann-communicating-with-slip-boxes.md`). Schmidt documents literal "black holes" in Luhmann's files — poorly linked regions untouched for decades. Atomicity without dense linking just produces smaller orphans; [[Bidirectional Links]] halve that risk by making every outgoing link discoverable from the other end.
- **Composition needs meta-notes.** Small notes require something to assemble them: Luhmann's hub cards and sparse keyword register, or modern *structure notes* — notes about other notes and their relationships, which overlap into a semilattice rather than a tree.

## Relation to this wiki

The [[LLM Wiki]] pattern inherits atomicity directly — its schema instruction "prefer many small linked pages over few long ones — connections are the point" is the principle of atomicity restated for pages. Andy Matuschak's [[Evergreen Notes]] ("evergreen notes should be atomic and concept-oriented") is the best-known contemporary restatement; it tightens Luhmann's practice by insisting each atom also be durable and declarative. See [[Ideas]] for candidate atoms waiting to be split out of this wiki's own pages.
