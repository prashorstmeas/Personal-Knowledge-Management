Source: https://arxiv.org/abs/2401.05856

# Seven Failure Points When Engineering a Retrieval Augmented Generation System

- **Authors:** Scott Barnett, Stefanus Kurniawan, Srikanth Thudumu, Zach Brannelly, Mohamed Abdelrazek (Applied Artificial Intelligence Institute, Deakin University)
- **Venue:** arXiv 2401.05856 (submitted 2024-01-11); also published at IEEE/ACM 3rd International Conference on AI Engineering (CAIN 2024), DOI 10.1145/3644815.3644945
- Captured 2026-07-07 from the arXiv abstract page and HTML full text (2401.05856v1).

## Abstract (summary)

An experience report examining failure points in RAG systems across three case studies from research, education, and biomedical domains. The authors identify "7 failure points to consider when designing a RAG system" and emphasize two overarching findings: "validation of a RAG system is only feasible during operation" and "the robustness of a RAG system evolves rather than designed in at the start." RAG systems combine semantic search with LLM generation to reduce hallucinations and provide source attribution, but inherit limitations from both information retrieval and LLM dependencies.

## The seven failure points

- **FP1: Missing Content.** The user asks a question that cannot be answered from the available documents; instead of admitting the knowledge gap, the system may respond anyway (falsely). Occurs at the indexing/retrieval stages.
- **FP2: Missed the Top Ranked Documents.** The answer exists in the corpus but does not rank high enough in retrieval. Only the top-K documents are returned, so answers below the cutoff are excluded.
- **FP3: Not in Context — Consolidation Strategy Limitations.** Documents containing the answer were retrieved but fail to make it into the LLM's context window during consolidation (token limits, merging strategy), preventing answer extraction despite successful retrieval.
- **FP4: Not Extracted.** "The answer is present in the context, but the large language model failed to extract out the correct answer" — typically caused by noise or contradictory information in the context, at the reader stage.
- **FP5: Wrong Format.** The LLM ignores formatting instructions (e.g., produce a table or list) despite explicit prompting; a final-stage output failure.
- **FP6: Incorrect Specificity.** The answer is at the wrong level of detail — too general or too specific for the user's need — despite relevant information being present.
- **FP7: Incomplete.** "Incomplete answers are not incorrect but miss some of the information even though that information was in the context" — partial extraction failure.

## Three case studies

| Aspect | Cognitive Reviewer | AI Tutor | BioASQ |
|--------|-------------------|----------|--------|
| Domain | Research literature | University education | Biomedical science |
| Document types | PDFs (variable size) | Videos, HTML, PDFs | Scientific PDFs |
| Corpus size | Unbounded (user uploads) | 38 documents | 4,017 documents |
| Test set | N/A | Active pilot (200 students) | 1,000 Q&A pairs |
| Status | Operating system | Operating system | Experimental study |
| Notable features | Runtime indexing; ranking algorithm | Whisper video transcription; query rewriting; chat history | Expert-curated biomedical questions |

Key learnings per case study:
- **Cognitive Reviewer:** documents are uploaded at runtime, so there is no development-time quality control over the corpus.
- **AI Tutor:** multimodal indexing matters; larger context (8K vs 4K tokens) improved accuracy, contradicting some prior findings.
- **BioASQ:** at scale, open-source embedding models performed comparably to closed-source alternatives on small text chunks.

## Lessons learned (mapped to failure points)

| Failure point | Lesson |
|---------------|--------|
| FP4 | Larger context windows improve results (contradicts some prior work on GPT-3.5) |
| FP1 | Semantic caching (prepopulating with FAQs) reduces cost/latency under concurrent load |
| FP5–7 | Fine-tuning may bypass safety training; fine-tuned LLMs in RAG systems need testing |
| FP2, FP4 | Adding metadata (filenames, chunk numbers) to chunks improves retrieval and context assembly |
| FP2, FP4–7 | Open-source embeddings are competitive with proprietary ones on small text |
| FP2–7 | RAG systems need continuous calibration at runtime because inputs are unknown in advance |
| FP1, FP2 | Pipeline configuration is essential: chunk size, embedding strategy, retrieval strategy, consolidation, context size, prompts must all be calibrated together |
| FP2, FP4 | End-to-end trained systems outperform bespoke assembled pipelines |
| FP2–7 | Testing is only feasible at runtime; offline evaluation is limited without labeled Q&A pairs |

## Trade-offs and future research directions

- **Chunking and embeddings:** chunking is non-trivial — "the quality of chunking affects the retrieval process in many ways." Open needs: comparative frameworks for heuristic vs semantic chunking; embeddings for multimedia (tables, figures, formulas); query preprocessing for ambiguous/negative queries.
- **RAG vs fine-tuning:** RAG offers continuous knowledge updates, per-chunk access control, and no data permanence in the model; fine-tuning imposes data curation overhead, embeds privacy concerns, and requires retraining as data changes. Systematic comparison across accuracy, latency, cost, robustness is an open gap.
- **Testing and monitoring:** need synthetic domain-specific Q&A test generation, quality metrics for cost/latency trade-offs, and adaptation mechanisms borrowed from self-adaptive systems.

## Overall conclusions

1. "Validation of a RAG system is only feasible during operation" — systems cannot be fully tested offline without domain-specific labeled data.
2. "The robustness of a RAG system evolves rather than designed in at the start" — continuous monitoring and calibration are required as real-world queries arrive.
