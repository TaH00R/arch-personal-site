---
title: "Day 05: Inverting the index"
date: "2026-12-09"
description: "SearchGO engineering guide: Inverting the index."
tags: ["Go", "Systems", "Information Retrieval"]
categories: ["SearchGO"]
highlightLanguages: ["go", "bash"]
---

<link rel="stylesheet" href="/assets/css/searchgo.css">
<script defer src="/assets/js/searchgo-data.js"></script>
<script defer src="/assets/js/searchgo-blog.js"></script>

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-04/">← Previous</a><a href="/blogs/searchgo/day-06/">Next chapter →</a></nav>

Searching every document for every query is a perfectly valid way to make a CPU sad. Instead, build the reverse mapping: from term to documents.


**Build-along:** [Download the complete teaching lab](/assets/searchgo/searchgo-lab.zip) · [Original day 05 study notes](https://github.com/TaH00R/searchGO/blob/main/docs/day-05/study.md). The recommended readings below are study guidance, not a claim that I personally completed every source.

## 01 · Read before implementing ranking

Read chapters 1, 4, 6, 7 and 11 of [Introduction to Information Retrieval](https://nlp.stanford.edu/IR-book/), [BM25 and Beyond](https://doi.org/10.1561/1500000019), [container/heap](https://pkg.go.dev/container/heap) and [encoding/gob](https://pkg.go.dev/encoding/gob). Focus on Boolean intersection, inverted index construction, document statistics, term weighting and top-k selection. The BM25 paper is more theoretical; you can implement the formula first and then return to the derivation.

## 02 · Inverted indexes

```text
D0: go is fast
D1: go makes concurrency easy
D2: concurrency is interesting

go          → [0,1]
concurrency → [1,2]
is          → [0,2]
```

Store sorted document IDs and term frequencies. AND is intersection; OR is union. Two sorted lists can be intersected in O(n+m) time with two monotonic cursors.

```go
func intersect(a, b []uint32) []uint32 {
    out := []uint32{}
    for i,j := 0,0; i < len(a) && j < len(b); {
        switch {
        case a[i] == b[j]: out = append(out,a[i]); i++; j++
        case a[i] < b[j]: i++
        default: j++
        }
    }
    return out
}
```

## 03 · Ranking with BM25

TF-IDF rewards within-document frequency and corpus rarity. BM25 additionally saturates frequency and normalizes document length. The following computes one term contribution, assuming valid positive corpus statistics:

```go
func bm25(tf, df, n, dl, avgDL, k1, b float64) float64 {
    idf := math.Log1p((n-df+0.5)/(df+0.5))
    return idf*tf*(k1+1)/(tf+k1*(1-b+b*dl/avgDL))
}
```

With k1=1.2, b=0.75 and average document length, repeating a term 100 times gives a frequency contribution of about 2.174, not 100. Rare terms carry larger IDF weights. Sum contributions across analyzed query terms and break equal scores deterministically.


<div class="sg-bm25" data-bm25><h3>Play with BM25</h3><p>Illustrative single-term contribution: IDF = 1, average document length = 100. Change the parameters; the curve is calculated from the formula, not benchmark data.</p><div class="sg-controls"><label>k1 <input type="range" min="0.1" max="3" step="0.1" value="1.2" data-k1><output data-k1-value>1.2</output></label><label>b <input type="range" min="0" max="1" step="0.05" value="0.75" data-b><output data-b-value>0.75</output></label><label>Document length <input type="range" min="25" max="300" step="5" value="100" data-dl><output data-dl-value>100</output></label></div><svg viewBox="0 0 360 200" role="img" aria-label="BM25 frequency saturation curve" data-bm25-plot></svg><p data-bm25-summary aria-live="polite"></p></div>

## 04 · First real index

60,000 imported AG News documents, 48,514 terms and 1,973,542 postings. Build time 1.55 seconds, GOB size 16.27 MiB. `new york` AND matched 3,109 documents.

## 05 · Your checkpoint

Implement Boolean matching, TF-IDF and BM25, document statistics and a persistent snapshot using GOB. Test score saturation, length normalization, ties, save/reload and empty queries. Read Introduction to Information Retrieval, chapters on indexes and scoring.

## 06 · Construct the index, one document at a time

Open `index.go` in the lab. A posting contains a document ID and a term frequency. A metadata record contains URL, title and length. The index owns a vocabulary map and the document table. Assign monotonically increasing IDs, then append one posting per distinct term in that document.

```go
type Posting struct { ID, TF uint32 }
type Meta struct { URL, Title string; Length uint32 }
type Index struct {
    Docs []Meta
    Terms map[string][]Posting
    Avg float64
}
```

Algorithm:

```text
for each document in deterministic order:
    tokens = analyze(document.text)
    id = current length of document table
    add metadata and length
    count occurrences of each term
    for each distinct term: append (id, count) to term's list
average length = total tokens / document count
```

Because IDs are assigned in increasing order, posting lists are naturally sorted even if Go iterates the frequency map in random order. Sort the vocabulary when serializing the map. If you parallelize construction, each shard must preserve or restore sorted order when merging. Reject overflow rather than casting a huge counter into uint32 and wrapping it.

For our fixture the lengths are 3, 4, 3; N=3 and average length is 10/3. `go` and `concurrency` each have document frequency 2, while `fast` has frequency 1. Document frequency isn't total corpus frequency. The repeated term `go` occurring twice in a single document would increase TF but not DF.

## 07 · A complete worked ranking example

Query `go concurrency`. In AND mode only D1 matches both. In OR mode all three match at least one. IDF for each of these two terms is `ln(1+(3-2+0.5)/(2+0.5)) = ln(1.6) ≈ 0.4700`. With k1=1.2, b=.75, D1 has length 4 and both terms occur once. Its normalization term is `1.2*(.25+.75*4/(10/3)) = 1.38`. Each term contributes about `0.4700*2.2/2.38 ≈ 0.4345`, so the document's total is approximately 0.869. D0 and D2 each contribute only one term and rank below it. Their lengths are identical, so they tie; lower document ID comes first in the lab.

TF-IDF is a separate baseline. For example, `tf * log(N/df)` is a valid simple variant; document length normalization and query weighting differ by implementation. State which formulation you use. Implement it behind a ranking option and test against hand-calculated scores; the teaching lab ships BM25, while production SearchGO supports both.

## 08 · Start with an exhaustive oracle

Implement term-at-a-time scoring using maps of document IDs to scores and match counts. For every unique query term, walk its posting list, accumulate its contribution and increment the match count. An AND result requires the match count to equal the number of unique query terms. OR requires at least one. Missing terms therefore produce zero AND results; repeated query terms in this lab are deduplicated. Empty queries produce no results.

Sort hits by decreasing score and increasing ID; truncate to k only after filtering. Return total count before truncation. This version is deliberately simple, because it becomes the oracle for all optimizations tomorrow. The lab names it `reference`. Test tie handling, missing terms, duplicate terms, empty index, invalid mode and invalid k. Floating-point scores should be compared with a documented tolerance if summation order differs; the lab uses identical sorted query-term order so its tests can compare exact values.

Save the index using `encoding/gob` first as an exercise. Encode a struct with exported fields, close the writer, reopen and compare metadata, posting lists and search results. Only decode files you trust, and impose an input limit. Tomorrow's storage chapter will replace this serialization with a custom format. The provided lab goes directly to its Day 7 file format in the CLI, but `Index` can be encoded with Gob in a separate test without changing retrieval.

## 09 · Run the tiny corpus, then import a larger one

```bash
go run . crawl -workers 1 -in docs.jsonl
go run . index -in docs.jsonl -out index.sglab
go run . search -out index.sglab -q "go concurrency" -mode and
go run . search -out index.sglab -q "go concurrency" -mode or
go test -run 'TestSearch|TestDifferential' -v
```

Expect one AND hit titled Concurrency and three OR hits, with Concurrency first. The lab reads `url`, `title`, `text` JSON fields, so an imported plain-text corpus can use the same format. Start with 1,000 documents before scaling. The lab intentionally caps its file at 64 MiB and documents at 100k; it is not the million-document production benchmark executable. For AG News, use a permitted dataset and convert records to JSONL while preserving their source and license; the [dataset reference](https://huggingface.co/datasets/fancyzhx/ag_news) is a starting point, not proof it is byte-identical to my historical input.

**Exit criteria:** postings are sorted with no duplicate IDs per term, corpus statistics match a manually verified fixture, AND/OR counts are correct, scores match a hand calculation, and saving/loading doesn't change ranking.

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-04/">← Previous</a><a href="/blogs/searchgo/day-06/">Next chapter →</a></nav>

