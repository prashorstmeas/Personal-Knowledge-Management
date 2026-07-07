# Log

Append-only record of wiki activity. Grep it: `grep "^## \[" notes/Log.md | tail -5`

## [2026-07-07] ingest | LLM Wiki (Karpathy gist)

Adopted the LLM Wiki pattern for this vault. Filed the gist as the first raw source (`raw/llm-wiki-karpathy.md`), wrote [[LLM Wiki]], created [[Index]] and this log, and added the schema in `CLAUDE.md` at the repo root.

## [2026-07-07] ingest | Zettelkasten cluster (council batch)

Researcher agent filed 3 sources (Luhmann's 1981 essay, Schmidt 2018 on the card index, zettelkasten.de introduction) and wrote [[Zettelkasten]], [[Niklas Luhmann]], [[Folgezettel]], [[Atomic Notes]].

## [2026-07-07] ingest | Memex & hypertext history cluster (council batch)

Researcher agent filed 4 sources (Bush's "As We May Think", Engelbart 1962, Nelson retrospective, hypertext timeline) and wrote [[Memex]], [[Vannevar Bush]], [[Hypertext]], [[Ted Nelson]], [[Douglas Engelbart]].

## [2026-07-07] ingest | Tools for thought cluster (council batch)

Researcher agent filed 4 sources (Matuschak–Nielsen, evergreen notes, Eliason on Roam, Nielsen on Anki) and wrote [[Tools for Thought]], [[Evergreen Notes]], [[Spaced Repetition]], [[Roam Research and Obsidian]].

## [2026-07-07] ingest | LLMs & knowledge work cluster (council batch)

Researcher agent filed 3 sources (RAG failure points, MemGPT, Anthropic context engineering) and wrote [[RAG]], [[LLM Memory]], [[Context Engineering]], [[Agentic Knowledge Bases]].

## [2026-07-07] lint | post-batch integration pass

Checked all `[[links]]` against filenames: every target resolves; no orphan pages. Remaining unresolved targets are deliberate syntax illustrations in code spans plus the [[Welcome]] demo link `[[Someday Projects]]`. Rebuilt [[Index]] with category sections (methods, tools & history, LLMs, people, sources).
