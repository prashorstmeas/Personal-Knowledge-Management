---
type: concept
title: Folgezettel
description: the branching note-ID scheme and fixed addresses as the enabling constraint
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

# Folgezettel

*Folgezettel* ("follow-up slip") is the name the [[Zettelkasten]] community gives to [[Niklas Luhmann]]'s branching note-ID scheme: every card gets a permanent alphanumeric address that encodes where it was *inserted*, so a train of thought can grow indefinitely between any two existing cards.

## The mechanism

Per `raw/schmidt-luhmanns-card-index-fabrication-of-serendipity.md`, each card's number fixes its position forever (*Stellordnung* — fixed placement, not content-based order). Card 1/1 is followed by 1/2; a later thought branching off 1/1 becomes 1/1a, inserted between them; branching continues by alternating numbers and letters:

```
1/1     a topic
1/1a    branch off an idea on 1/1
1/1b    continuation of 1/1a
1/1b1   branch off 1/1b
1/1b1a  branch off 1/1b1
1/2     continuation of 1/1
```

Real addresses got long — Schmidt cites `21/3a1p5c4fB1a`, 13 digits deep, opening the subsection "Confidentiality." Luhmann called the resulting property "capacity for internal ramifications" (*innere Verzweigungsfähigkeit*); in his own essay he calls it "internal growth" (*Wachstum nach innen*) — "we do not need to add notes at the end, but we can connect them anywhere" (per `raw/luhmann-communicating-with-slip-boxes.md`).

## What the numbers do — and don't — mean

- **They are addresses, not an outline.** Schmidt is explicit that the number alone "does not really inform about the relations between different notes": Luhmann broke his own alternation rule, and a sequence 1 – 1a – 1b could just as well be one continuous argument as three branches. The hierarchy is *arbitrary*, a filing convenience.
- **Insertion needs only a local fit.** A new card must relate somehow to its neighbor — no overarching system required. Repeated branching produces "a sequence of cards leading thematically and conceptually farther and farther away from the initial subject." Luhmann treated this drift as a feature: it injects the randomness that makes serendipity possible.
- **Position implies no importance.** There are no privileged places; a note's value comes entirely from the web of links and back-links around it — the same claim [[Bidirectional Links]] makes for this wiki.

## Fixed addresses are the enabling constraint

Luhmann's essay presents the fixed number as *the* foundational decision: "This decision about structure is that reduction of the complexity of possible arrangements which makes possible the creation of high complexity in the card file." Because addresses never change, links never break, so cross-references can accumulate for decades. The zettelkasten.de introduction calls the fixed address "the alpha and omega of the world of Zettelkasten — everything becomes possible because of it" (per `raw/zettelkasten-de-introduction.md`).

## Digital descendants

For paper, the Luhmann-ID doubles as a physical filing scheme. Digital systems only need an address, not a place, so common alternatives (per `raw/zettelkasten-de-introduction.md`) are:

- **Time-based IDs** (e.g. `202006110955`) — simple, unique, human-readable creation time.
- **Title-as-ID** — what this wiki uses: the filename is the address, and `[[Title]]` links resolve against it. The known cost, flagged both by zettelkasten.de and by this repo's own conventions, is that renaming breaks inbound links unless software or discipline compensates.

Whether digital users should *keep* folgezettel numbering (to force each note into an explicit sequence) or rely purely on links and search is a long-running community debate; Luhmann's own register-plus-surfing retrieval style suggests the links, not the numbers, carried the intellectual weight. Compare [[Memex]] trails and [[Evergreen Notes]] for neighboring answers to the same addressing problem.
