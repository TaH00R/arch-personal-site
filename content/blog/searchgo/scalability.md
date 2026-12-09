---
title: "Bonus: One million documents"
date: "2026-12-09"
description: "SearchGO engineering guide: One million documents."
tags: ["Go", "Systems", "Information Retrieval"]
categories: ["SearchGO"]
highlightLanguages: ["go", "bash"]
---

<link rel="stylesheet" href="/assets/css/searchgo.css">
<script defer src="/assets/js/searchgo-data.js"></script>
<script defer src="/assets/js/searchgo-blog.js"></script>

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-10/">← Previous</a></nav>

Wikipedia was the bonus round. I imported an English snapshot, filtered and deduplicated text, truncated articles to 1,000 whitespace-separated words and produced nested corpus prefixes. This was not a million-page live crawl.

## 01 · Construction

| Documents | Build seconds | Index MiB | Peak RSS GiB |
|---:|---:|---:|---:|
| 60k | 6.82 | 37.97 | .73 |
| 100k | 11.31 | 61.47 | 1.08 |
| 250k | 25.26 | 146.59 | 2.48 |
| 500k | 46.82 | 279.05 | 4.33 |
| 1M | 90.05 | 519.60 | 7.82 |

The million-document index had 2.78 million terms and 195.6 million postings. Then my own resource limits rejected it. Technically, the safety feature was working. I raised file, term and posting limits while retaining validation; larger accepted indexes increase memory exposure.

## 02 · Explore the measured scaling

<div class="sg-chart" data-chart="scale"></div>

At 48 clients, OR optional-count throughput fell from 31,646 to 4,205 QPS; median round P99 rose from 4.553 to 47.210 ms. At 12 clients all four modes had median round P99 below 20 ms even at 1M. More postings, candidates and memory pressure are plausible contributors; profiling is needed to isolate them.

The historical scalability suite recorded about 9.77 million HTTP requests and zero reported errors over 300 short rounds. Success does not establish ranking correctness. The original full differential test was not completed, and recovered logs alone cannot verify the original corpus byte for byte. A small 15-document fixture later passed 64 auto/reference checks.

## 03 · What's next?

Segmented indexes, more compact in-memory representations, lazy decoding and better cost-based planning are interesting directions. But the initial goal was 50,000 documents and 20 ms, not rebuilding the entire search industry. I think my laptop has earned a break.

[Full engineering journal and evidence](https://github.com/TaH00R/searchGO).

## 04 · Reproduce the scaling experiment on your machine

Read [Stanford IR chapters 4 and 5](https://nlp.stanford.edu/IR-book/), [Go diagnostics](https://go.dev/doc/diagnostics) and the [Wikipedia dataset reference](https://huggingface.co/datasets/wikimedia/wikipedia). Start with the production SearchGO repository, not the small teaching lab. The latter has intentional 100k-document and 64 MiB limits. Read the [scalability scripts](https://github.com/TaH00R/searchGO/tree/main/benchmarks/comparison/scalability) and their README before running them; they were reconstructed from historical work. Check the dataset rights, available storage and memory, dependencies, and script flags.

Prepare nested prefixes of a fixed snapshot (the historical run used `20231101.en`): 60k, 100k, 250k, 500k and 1M. Keep document order fixed, hash each generated input, and record the exact preprocessing version. Historical preprocessing truncated articles to 1,000 whitespace-separated words and filtered duplicates and short entries. Verify the accepted count and record rejected/duplicate records. A different snapshot or changed filtering can change query selectivity, even if the document count agrees.

Build the smallest index first. Record build wall time, output bytes, token count, term count, posting count and peak RSS. Load the server separately; verify readiness and its reported document count before issuing requests. Keep the same query list at every size. Run AND/OR, exact/nonexact, and 1, 4, 12, 24, 48 clients in separate configurations with three rounds, keeping raw outputs. The historical workload was 16 queries, including common, rare and deliberately absent terms. Use [the restored list](https://github.com/TaH00R/searchGO/blob/main/benchmarks/comparison/scalability/queries.txt), not a handful of convenient queries picked after looking at the results.

Compare the engine's optimized and reference results at each size before making performance claims. For a large corpus this may be expensive; sample a predeclared workload and report exactly what you checked. The original million-document differential experiment remains incomplete. Keep build and query memory separate, record the resource limit configuration, and stop if memory pressure would make your machine unusable. My 1M build reached 7.82 GiB RSS; that's an observation on one corpus, not a universal RAM requirement.

## 05 · A final systems exercise

Plot throughput and P99 against both document count and posting count, and compare index bytes per posting. Build a CPU profile of a broad query at 60k and 1M. Does the hot path change? Are you spending time in scoring, cursor advancement, allocation, or memory access? Don't invent the answer based on the graph. Use the profiler. If you add lazy decoding or segmented indexes, compare against the original engine with identical retrieval semantics before interpreting any speedup.

**Final deliverable:** your own engine, an independent correctness oracle, a documented storage format, a working search UI, and a benchmark report whose claims match the data. The fact that you built a search engine is interesting; the fact that you can explain and verify how it works is even more useful.

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-10/">← Previous</a></nav>

