---
title: "Day 06: How not to score every document"
date: "2026-12-09"
description: "SearchGO engineering guide: How not to score every document."
tags: ["Go", "Systems", "Information Retrieval"]
categories: ["SearchGO"]
highlightLanguages: ["go", "bash"]
---

<link rel="stylesheet" href="/assets/css/searchgo.css">
<script defer src="/assets/js/searchgo-data.js"></script>
<script defer src="/assets/js/searchgo-blog.js"></script>

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-05/">← Previous</a><a href="/blogs/searchgo/day-07/">Next chapter →</a></nav>

My first scorer allocated about 696 KB per query. It was doing maths, not rendering a feature-length movie, so that felt excessive. Profiling showed the score map and intermediate posting ID arrays were the real problem.


**Build-along:** [Download the complete teaching lab](/assets/searchgo/searchgo-lab.zip) · [Original day 06 study notes](https://github.com/TaH00R/searchGO/blob/main/docs/day-06/study.md). The recommended readings below are study guidance, not a claim that I personally completed every source.

## 01 · The reading list that actually matters

Read Stanford IR chapters 5 and 7 in [the IR book](https://nlp.stanford.edu/IR-book/), Turtle and Flood's *Query Evaluation: Strategies and Optimizations* (1995, MaxScore), [Broder et al., WAND (2003)](https://research.ibm.com/publications/efficient-query-evaluation-using-a-two-level-retrieval-process), [Ding and Suel, Block-Max indexes (2011)](https://doi.org/10.1145/2009916.2010048), and [Go's pprof guide](https://go.dev/blog/pprof). Start with DAAT and heaps. Don't try reading three dynamic-pruning papers simultaneously if you haven't implemented a sorted-list intersection yet. That's a very efficient way to understand none of them.

## 02 · TAAT vs DAAT

Term-at-a-time traverses each term's postings and accumulates scores in a map. Document-at-a-time instead advances posting cursors in document order, completes one candidate score and maintains a bounded min-heap of the best K. For AND, drive candidates from the shortest list; advance other cursors to match. Galloping seeks bracket a target using exponentially growing steps, then binary search.

## 03 · MaxScore and WAND

Once the top-K heap is full, its weakest score becomes a competitive threshold. Safe upper bounds let us skip work that cannot enter the heap. MaxScore separates essential from nonessential terms based on their bounds. WAND orders cursors by document ID, accumulates bounds until a pivot can reach the threshold, and advances earlier cursors to that pivot when safe.

```text
cursor A: doc 10, bound 2
cursor B: doc 18, bound 3
cursor C: doc 25, bound 5
threshold: 6
```

The bounds before doc 25 add up to 5, so earlier candidates cannot beat 6. Preserve score ties; pruning at equality without accounting for tie-breaking can change the top K.

## 04 · Block-Max and planning

Global term bounds can be loose. Divide postings into blocks and compute safe local bounds. A conservative Block-Max variant can skip ranges with insufficient combined scores. Smaller blocks improve bounds but cost metadata; I provisionally chose 16. Adaptive planning selects a strategy based on query characteristics. For short posting lists, plain DAAT may win by avoiding bookkeeping.

Exact match counts complicate pruning: skipped candidates may still match. Keep the exhaustive reference and distinguish exact counts from optional-count results.

## 05 · Your checkpoint

The historical warm baseline was 690.568 µs and 696,387 B/op; the optimized checkpoint reached 86.755 µs and 536 B/op. Compare every strategy against reference IDs, scores, ordering and counts where promised. Generate random postings and fuzz iterators. Study MaxScore, WAND and Block-Max research before implementing the bounds.

## 06 · Implement DAAT as the first optimization

The lab's `reference` function allocates a map of candidate scores. Its `search` function keeps one cursor per posting list and a bounded heap. At each step, find the smallest current ID, add contributions from all lists currently at that ID, advance those cursors, and evaluate the AND/OR predicate. Insert qualifying hits into a heap of size k. Its root is the *worst* retained hit, including the tie rule. If the next candidate beats the root, replace the root. Finally sort the retained hits in result order.

```text
A: [1, 3, 7, 9]
B: [2, 3, 7, 8]
step   current ID   contributors   AND match?
1      1            A              no
2      2            B              no
3      3            A,B            yes
4      7            A,B            yes
5      8            B              no
6      9            A              no
```

This simple multiway merge scans all active cursor heads each step; for q distinct terms and P visited postings, the work is at most O(qP + M log k), where M is the number of matches. Query state is O(q+k) instead of a map proportional to the number of candidates. A more advanced AND iterator can drive from the shortest list and seek others. Implement a monotonic `Seek(target)` using exponential stepping to bracket the target, followed by binary search; check that exhausted iterators stay exhausted. Do not reset a cursor to the start at each candidate.

## 07 · Dynamic pruning: the threshold is a proof obligation

For nonnegative BM25 contributions, precompute a safe maximum for each posting list using the same scoring function as actual retrieval. A term's global bound must be at least as large as every contribution from that term. The current top-k threshold is only meaningful once the heap is full. An upper bound **strictly below** the worst retained score permits a skip; equality may matter when document IDs break ties. Floating-point rounding must not turn an upper bound into an underestimate. Use conservative bounds, consistent summation and differential tests rather than assuming mathematical real numbers behave exactly like float64.

### MaxScore exercise

Sort terms by increasing upper bound and partition them into nonessential and essential terms. If the sum of the first group's bounds is strictly below the threshold, a document occurring solely in that group cannot enter the result heap. Use essential lists to generate candidates; look up nonessential contributions only when the remaining bounds allow a competitive result. Recompute the partition as the threshold rises. This is an OR top-k optimization; for AND or exact counting use a separately justified strategy or fall back to exhaustive DAAT.

### WAND exercise

Maintain cursor order by current document ID. Sum upper bounds from the smallest cursor until the cumulative bound can reach the threshold. The current ID at that point becomes the pivot. If no pivot exists, no remaining candidate can reach the threshold. If the minimum current ID equals the pivot, score that document using all matching terms and advance the matching cursors. Otherwise seek one or more earlier cursors to the pivot. For example, current IDs 10, 18, 25 with bounds 2, 3, 5 and threshold 6 yield pivot 25; neither cursor alone nor the first two together can reach 6. Use inclusive pivot checks to preserve possible ties.

### Block-Max exercise

Store the maximum score contribution within each posting block and its final document ID. At a candidate range, bound *all* terms that could contribute throughout the range; the range must end no later than any participating block's valid boundary. If the combined bound is strictly below the threshold, advance past that range. Never apply a bound outside its block. Start with 16-posting blocks, then compare 8, 32, 64 and 128. A small block improves precision but adds metadata and maintenance cost.

The lab implements exact DAAT and a reference oracle, not the production MaxScore/WAND/Block-Max algorithms. For the latter, follow the production implementation and write the exercises as separate functions, initially only for OR with optional count. Browse [retrieval source](https://github.com/TaH00R/searchGO/tree/main/internal/retrieval) and the [Day 6 engineering journal](https://github.com/TaH00R/searchGO/blob/main/docs/day-06/progress.md). This is a serious extension, not three lines of pseudocode magically becoming a fully tested optimizer.

## 08 · Make correctness executable

```bash
go test -run TestDifferential -count=1 -v
go test -run '^$' -bench BenchmarkSearch -benchmem -count=5
```

The supplied deterministic randomized test runs 50 corpora, six queries, both modes and three k values: 1,800 comparisons between the lab's DAAT and reference. Extend it to every new strategy. Add common-term and rare-term mixtures, empty lists, equal scores, high frequencies, short and long documents, zero-result queries, k larger than candidate count and repeated terms. Compare ordered IDs, scores and exact counts where promised. If you prune for top-k, counts may be unavailable; expose that as an explicit API contract. Never report the number of scored candidates as total matches.

Benchmark the exact same queries against each implementation, using CPU and allocation profiles. For the lab:

```bash
go test -run '^$' -bench BenchmarkSearch -benchmem -cpuprofile cpu.prof -memprofile mem.prof
go tool pprof -top cpu.prof
go tool pprof -top -alloc_space mem.prof
```

The tiny fixture is useful for correctness, not credible evidence of large-corpus performance. Add a generated or imported corpus to your own benchmark. Record k, mode, exact-count policy, corpus length distribution and cache state. Use a planner only after collecting evidence: short intersections may prefer DAAT, broad OR queries may benefit from safe pruning, and precomputing block bounds is only useful when its load/build cost is justified.

**Exit criteria:** the baseline and DAAT return identical ranked results, your heap never exceeds k, cancellation works, and every optional pruning strategy passes the same oracle before you publish a speedup.

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-05/">← Previous</a><a href="/blogs/searchgo/day-07/">Next chapter →</a></nav>

