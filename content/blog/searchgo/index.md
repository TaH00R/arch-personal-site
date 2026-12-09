---
title: "Build a Search Engine in 10 Days in GoLang"
date: "2026-12-09"
description: "A hands-on guide to crawling, ranking, SGIDX and benchmarking a million-document search engine."
tags: ["Go", "Systems", "Information Retrieval"]
categories: ["SearchGO"]
highlightLanguages: ["go", "bash"]
---

<link rel="stylesheet" href="/assets/css/searchgo.css">
<script defer src="/assets/js/searchgo-data.js"></script>
<script defer src="/assets/js/searchgo-blog.js"></script>

I had a very normal thought: what actually happens between typing something into a search bar and getting the results back?

The sensible thing would have been to read a book about information retrieval. Instead, I gave myself ten days to build a search engine in Go. Somewhere between the first crawler and the millionth Wikipedia article, things got a little out of hand.

The target was 50,000 documents and a local browser search in under 20 ms. I ended up writing a crawler, a ranked inverted index, several retrieval algorithms and my own binary index format, SGIDX. Then I made six existing engines participate in a benchmark they had not agreed to.

## 01 · The thing actually works {#demo}

<div class="sg-video">
    <video controls preload="metadata" playsinline
        aria-label="SearchGO product showcase"
        style="width: 100%; display: block; border-radius: 8px;">
        <source src="/assets/videos/searchgo.mp4" type="video/mp4">
        Your browser does not support video playback.
    </video>
</div>

<div class="sg-stats">
    <div>
        <strong>1,000,000</strong>
        <span>documents indexed</span>
    </div>
    <div>
        <strong>90.05 s</strong>
        <span>million-document build</span>
    </div>
    <div>
        <strong>5.3 ms</strong>
        <span>browser P99 · 60k AG News</span>
    </div>
    <div>
        <strong>4,205 QPS</strong>
        <span>best median at 1M documents</span>
    </div>
</div>

## 02 · The benchmark rabbit hole {#benchmarks}

Here are the recorded results from my Intel i5-13420H laptop. Change the client count, switch between throughput and latency, or replay the measured concurrency sweep. No fabricated live traffic: these controls explore historical measurements.

<div class="sg-chart" data-chart="http"></div>

SearchGO ran natively and the HTTP competitors ran in containers. The strict AND workload used 60,000 AG News documents and top ten results. Meilisearch agreed with nine of ten expected counts; the other three agreed with all ten. These are not equivalent products or universal speed rankings.

<div class="sg-chart" data-chart="library"></div>

The library experiment uses 20 shared-token AND/OR workloads. Tantivy wins exact-count throughput at several worker counts; Lucene wins single-worker nonexact throughput. The annoying thing about benchmarking is that the answer is usually “it depends.”

## 03 · What we're building {#architecture}

```text
URLs / imported corpus
         ↓
Crawler → document analysis → inverted index → SGIDX
                                 ↓
Query → analysis → planner → BM25 / top-k → HTTP / browser
```

You should be comfortable with Go slices, maps, structs, goroutines, basic HTTP, queues and heaps. You do not need a PhD in search. Start with a correct baseline, then measure before optimizing.

## How to use this course {#build-along}

This isn't just a changelog. The goal is to leave with something of your own, not to memorise the names of twelve retrieval algorithms and then stare at a blank editor.

[Download the complete runnable teaching lab](/assets/searchgo/searchgo-lab.zip) or start with a blank Go module and implement each chapter's checkpoint. The lab includes a local crawler, Unicode tokenization, a ranked inverted index, reference and DAAT retrieval, a compressed binary file, an HTTP service and browser interface, tests and a benchmark. It is intentionally much smaller than SearchGO. The production source is the reference for advanced exercises: robust public crawling, durable state, Porter2, pruning, full SGIDX, atomic reload and prefix expansion. The teaching codec is called SGLAB1, not SGIDX. You can build an independent working engine with the lab; reproducing every production feature will require completing the advanced exercises and studying the linked source.

**Your prerequisites:** install [Go](https://go.dev/doc/install), Git and an editor. Check `go version`. The teaching lab requires Go 1.23+, the original repository Go 1.26+. Read the [Go tour](https://go.dev/tour/) if slices, maps or interfaces feel unfamiliar. Use [Stanford's freely available IR book](https://nlp.stanford.edu/IR-book/) as the course textbook. The recommended readings in each chapter are targeted to that day's work. They are not claims that I personally finished every paper.

Use each day in three passes: study the concepts; implement the smallest correct version; test it and record the measurements. If a checkpoint takes two days, that's fine. Ten days was my project constraint, not a universal learning schedule. Keep a Git commit at every checkpoint and avoid optimizing anything that hasn't passed the reference tests.

## 04 · The ten-day guide {#chapters}

Read in order if you're building along, or skip straight to SGIDX if binary formats are your particular flavour of suffering.

<div class="sg-chapters">
<a href="/blogs/searchgo/day-01/"><span>DAY 01</span><strong>The first crawler</strong><span aria-hidden="true">→</span></a>
<a href="/blogs/searchgo/day-02/"><span>DAY 02</span><strong>Goroutines enter the chat</strong><span aria-hidden="true">→</span></a>
<a href="/blogs/searchgo/day-03/"><span>DAY 03</span><strong>Everything fails eventually</strong><span aria-hidden="true">→</span></a>
<a href="/blogs/searchgo/day-04/"><span>DAY 04</span><strong>Making documents searchable</strong><span aria-hidden="true">→</span></a>
<a href="/blogs/searchgo/day-05/"><span>DAY 05</span><strong>Inverting the index</strong><span aria-hidden="true">→</span></a>
<a href="/blogs/searchgo/day-06/"><span>DAY 06</span><strong>How not to score every document</strong><span aria-hidden="true">→</span></a>
<a href="/blogs/searchgo/day-07/"><span>DAY 07</span><strong>SGIDX: designing a binary index</strong><span aria-hidden="true">→</span></a>
<a href="/blogs/searchgo/day-08/"><span>DAY 08</span><strong>From algorithm to HTTP service</strong><span aria-hidden="true">→</span></a>
<a href="/blogs/searchgo/day-09/"><span>DAY 09</span><strong>A search engine needs a search bar</strong><span aria-hidden="true">→</span></a>
<a href="/blogs/searchgo/day-10/"><span>DAY 10</span><strong>Making search engines fight each other</strong><span aria-hidden="true">→</span></a>
<a href="/blogs/searchgo/scalability/"><span>BONUS</span><strong>One million documents</strong><span aria-hidden="true">→</span></a>
</div>

## 05 · How far can we push it? {#scale}

<div class="sg-chart" data-chart="scale"></div>

At a million documents, the recorded median round P99 stayed under 20 ms for all four tested modes at 12 clients, but not at 48. The full million-document differential correctness check is still outstanding. The chart is not a promise that every query will finish in 20 ms.

[Source code and engineering notes](https://github.com/TaH00R/searchGO) · [Start Day 1](/blogs/searchgo/day-01/)
