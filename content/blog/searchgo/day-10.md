---
title: "Day 10: Making search engines fight each other"
date: "2026-12-09"
description: "SearchGO engineering guide: Making search engines fight each other."
tags: ["Go", "Systems", "Information Retrieval"]
categories: ["SearchGO"]
highlightLanguages: ["go", "bash"]
---

<link rel="stylesheet" href="/assets/css/searchgo.css">
<script defer src="/assets/js/searchgo-data.js"></script>
<script defer src="/assets/js/searchgo-blog.js"></script>

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-09/">← Previous</a><a href="/blogs/searchgo/scalability/">Next chapter →</a></nav>

The original goal was complete. Naturally, I made six existing search engines fight each other instead of going outside.


**Build-along:** [Download the complete teaching lab](/assets/searchgo/searchgo-lab.zip) · [Original day 10 study notes](https://github.com/TaH00R/searchGO/blob/main/docs/day-10/study.md). The recommended readings below are study guidance, not a claim that I personally completed every source.

## 01 · What to study to make the benchmarks credible

Read [Stanford IR chapter 8](https://nlp.stanford.edu/IR-book/), [Go testing](https://pkg.go.dev/testing), [benchstat](https://pkg.go.dev/golang.org/x/perf/cmd/benchstat), [BEIR](https://github.com/beir-cellar/beir), and the engine documentation for [Bleve](https://blevesearch.com/), [Tantivy](https://docs.rs/tantivy/), [Lucene](https://lucene.apache.org/), [Elasticsearch](https://www.elastic.co/docs/), [Meilisearch](https://www.meilisearch.com/docs) and [Typesense](https://typesense.org/docs/). Focus on benchmark methodology and API semantics before trying to recreate the charts.

## 02 · Library comparison

Use a shared pretokenized corpus and 20 AND/OR workloads. Both historical input files were later reproduced byte for byte, and all expected counts agreed. Compare library calls separately from HTTP services. Exact counting changes the cost of a query; do not compare it blindly with optional counting.

<div class="sg-chart" data-chart="library"></div>

Tantivy leads some exact-count configurations, Lucene leads single-worker nonexact, and SearchGO leads several concurrent top-k workloads. The point is to understand where each implementation works well.

## 03 · HTTP comparison

<div class="sg-chart" data-chart="http"></div>

The strict workload used 60k AG News documents, ten AND queries, top ten and short localhost rounds. SearchGO ran natively; competitors used containers. Different responses, scoring, capabilities and environments limit interpretation.

## 04 · Storage and relevance

<div class="sg-chart" data-chart="index"></div>

| Engine | nDCG@10 | MRR@10 | Recall@100 |
|---|---:|---:|---:|
| SearchGO | .661676 | .627618 | .885889 |
| Bleve | .663929 | .621586 | .881222 |
| Tantivy | .661084 | .627037 | .889222 |
| Lucene | .661084 | .627037 | .889222 |

SciFact: 5,183 documents and 300 judged queries. nDCG rewards relevant documents near the top, MRR rewards an early first relevant result, recall measures the fraction retrieved. Close point estimates do not prove equivalence. Bleve also had separate sequential and parallel comparison runs in the repository.

## 05 · Your checkpoint

Record hardware, software versions, inputs, query semantics, warmup, concurrency, error counts and percentile definitions. Keep raw results. The recovered Tantivy implementation still needs full compile verification; production Go tests and shared input hashes passed. Do not declare universal superiority from these experiments.

## 06 · Establish a fair experiment

Choose a corpus and write down its SHA-256, document count, token count, average length and analysis configuration. Export preprocessed tokens when comparing libraries. Freeze query strings, AND/OR semantics, k, count policy, ranking configuration and tie handling. Separate index construction, open time, steady-state retrieval and HTTP round-trip. Include process setup and cache state in your methodology. A library returning document IDs is not doing the same amount of work as a server returning JSON metadata over HTTP.

For the lab, start with `go test -run '^$' -bench BenchmarkSearch -benchmem -count=5`. Add a larger corpus before interpreting performance. Run the same code with a reference scorer and DAAT, and record ns/op, B/op and allocs/op. Avoid timing index construction inside the query loop unless that's explicitly the operation you're studying. Record the machine, OS, Go version, CPU governor and concurrency. Keep the raw output.

### Throughput and latency are not interchangeable

Throughput is completed requests divided by elapsed time. Latency is the duration of an individual request. At 48 workers, aggregate `ns/op` is not the latency a user experiences. Measure each request separately. For N sorted samples and nearest-rank percentile p, use index `ceil(p*N/100)-1`; with 200 samples, P99 is the 198th ordered observation. A median of per-round P99s is not the same as P99 of all pooled requests. Label which one you report.

Closed-loop clients send the next request after the previous completes. This is easy to implement, but may underrepresent queueing under independent real-world arrival rates. For a more complete study, add an open-loop load generator and measure scheduled-start delays, rejections and dropped work. Don't silently remove timeouts from the latency distribution or count failed requests as successes.

## 07 · Implement the comparison yourself

Use the repository's [shared preparation](https://github.com/TaH00R/searchGO/tree/main/benchmarks/comparison/shared), [Bleve module](https://github.com/TaH00R/searchGO/tree/main/benchmarks/comparison/bleve), [Tantivy/Lucene harnesses](https://github.com/TaH00R/searchGO/tree/main/benchmarks/comparison) and [HTTP runner](https://github.com/TaH00R/searchGO/tree/main/benchmarks/comparison/http) as concrete implementation references. Historical dependency versions and setup are recorded in [reproduction.md](https://github.com/TaH00R/searchGO/blob/main/docs/day-10/reproduction.md). Use pinned versions rather than `latest`. The original shared Phase A inputs were reproduced byte-for-byte after recovery, but the reconstructed Tantivy build on Windows remains unverified. Start with one competitor and one correctness-checked workload before adding the others.

1. Index the same pre-analyzed tokens with each library, preserving numeric IDs.
2. Execute each query once and check expected match count and result validity.
3. Warm up, then repeat the same ordered workload at 1, 4, 12, 24 and 48 workers.
4. Record per-request durations and completed work; keep each round independently.
5. Compare exact count and top-k separately. Compute per-workload ratios and, if summarizing equally weighted ratios, a geometric mean. Also report individual workloads and losses.
6. For HTTP engines, use separate fixed service configurations and response semantics; record container/native differences. Report mismatches instead of forcing apparent agreement.

## 08 · Relevance is part of the benchmark

For a query with binary relevance judgments, precision@k is relevant retrieved in the first k divided by k; recall@k is relevant retrieved divided by total known relevant. Reciprocal rank is 1 divided by the rank of the first relevant hit, or zero if none in the evaluated range. For graded relevance, DCG sums `(2^rel - 1)/log2(rank+1)`; normalize by the ideal ranking's DCG to obtain nDCG. Define behavior when there are no judged relevant documents and average consistently across the same queries.

Example: suppose relevant IDs are 2 and 5; a ranked list `[7,2,8,5]` has reciprocal rank 1/2 and recall@4 of 1. Rearranging the list to `[2,5,7,8]` improves early ranking without changing recall. This is why count equality is not a relevance metric.

Evaluate with SciFact or another licensed judged dataset. Preserve query IDs, judgments and run files. Compare per-query metrics rather than relying on one average; paired resampling can quantify uncertainty. The historical SearchGO/Bleve comparison's small point-estimate differences do not establish a winner. The library experiments also differ in index fields and scoring implementations.

## 09 · Publish evidence, not just the bar chart

Include environment information, corpus checksums, commands, raw run files, errors, correctness checks, versioned harnesses and any reconstruction caveats. State where other engines beat your engine, because that's where your next interesting engineering problem is hiding. For SearchGO the full original million-document ranking comparison remains incomplete, and the recovered Wikipedia logs alone cannot establish byte-for-byte corpus reproduction. The reconstructed scripts are useful, but they are not the original source snapshots.

**Exit criteria:** a stranger can identify what you measured, reproduce the setup with documented inputs, verify matching semantics, inspect raw measurements and see limitations without needing to trust the prettiest graph on your website.

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-09/">← Previous</a><a href="/blogs/searchgo/scalability/">Next chapter →</a></nav>

