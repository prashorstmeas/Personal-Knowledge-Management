---
type: concept
title: Memex
description: Bush's 1945 device; associative trails as the ancestor of linking
tags:
  - history
  - tools
sources:
  - id: bush-as-we-may-think
    title: As We May Think — Vannevar Bush (The Atlantic Monthly, July 1945)
    resource: https://www.w3.org/History/1945/vbush/vbush-all.shtml
  - id: reisman-legacy-of-ted-nelson
    title: '"As We Will Think" — The Legacy of Ted Nelson, Original Visionary of the Web (Richard Reisman, Medium)'
    resource: https://rreisman.medium.com/as-we-will-think-the-legacy-of-ted-nelson-original-visionary-of-the-web-f4f69a60bd6
  - id: wikipedia-history-of-hypertext
    title: History of hypertext (Wikipedia)
    resource: https://en.wikipedia.org/wiki/History_of_hypertext
generated:
  by: process:llm-wiki-ingest
  at: 2026-07-07T00:00:00Z
---

# Memex

The memex is a hypothetical personal knowledge machine proposed by [[Vannevar Bush]] in "As We May Think" (The Atlantic Monthly, July 1945). Per `raw/bush-as-we-may-think.md`: "a device in which an individual stores all his books, records, and communications, and which is mechanized so that it may be consulted with exceeding speed and flexibility. It is an enlarged intimate supplement to his memory."

## The device

A desk with slanting translucent screens, a keyboard, and levers, storing an entire library on microfilm. The owner buys pre-recorded content (books, periodicals) and photographs in personal notes and memoranda. Capacity was meant to feel unlimited — inserting 5,000 pages a day would take hundreds of years to fill it — "so he can be profligate and enter material freely."

## Associative trails — the essential feature

Bush's diagnosis was that indexing is the bottleneck, not storage: hierarchical filing puts each item in one place, but "the human mind does not work that way. It operates by association." The memex's defining mechanism is **associative indexing**: with two items on adjacent screens, "the user taps a single key, and the items are permanently joined." Chained joins form a named **trail** — a personal path through documents that reads "as though the physical items had been gathered together from widely separated sources and bound together to form a new book." Any item can belong to many trails, and trails, unlike memory, do not fade.

His worked example: a researcher comparing the Turkish and English bow builds a trail through encyclopedias and histories, inserts his own comments, and branches onto a side trail through textbooks on elasticity. Years later the whole trail can be replayed, copied, and given to a friend to insert into *their* memex — trails were meant to be shareable artifacts. Bush even foresaw a profession of **trail blazers**, "those who find delight in the task of establishing useful trails through the enormous mass of the common record."

## Legacy

- The essay directly inspired both [[Douglas Engelbart]] and [[Ted Nelson]], the two people credited with inventing [[Hypertext]] (per `raw/wikipedia-history-of-hypertext.md`). Nelson's 1968 essay "As We Will Think" argued the memex is usually misread as an information-retrieval machine when it is really about new forms of interwoven documents (per `raw/reisman-legacy-of-ted-nelson.md`).
- Trails are an ancestor of the `[[links]]` in this vault — see [[Bidirectional Links]] — and of association-first note systems like [[Zettelkasten]].
- [[LLM Wiki]] names the memex as the pattern this vault follows: a private, curated store where the trails matter as much as the documents. Bush never solved *who maintains the trails* (his trail blazers were humans); the LLM Wiki's answer is that the LLM does — maintenance cost falls to near zero.

## What Bush got wrong (or early)

The memex was electromechanical — microfilm, levers, dry photography — because Bush extrapolated from 1945 technology; digital computers barely figure in it beyond faster "arithmetical machines." And where Bush imagined a *private* device with shareable trails, the actual descendant — the Web — became a public commons that dropped the personal-annotation and trail-sharing layer almost entirely (see [[Hypertext]]).
