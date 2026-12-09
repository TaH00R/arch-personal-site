---
title: "Day 03: Everything fails eventually"
date: "2026-12-09"
description: "SearchGO engineering guide: Everything fails eventually."
tags: ["Go", "Systems", "Information Retrieval"]
categories: ["SearchGO"]
highlightLanguages: ["go", "bash"]
---

<link rel="stylesheet" href="/assets/css/searchgo.css">
<script defer src="/assets/js/searchgo-data.js"></script>
<script defer src="/assets/js/searchgo-blog.js"></script>

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-02/">← Previous</a><a href="/blogs/searchgo/day-04/">Next chapter →</a></nav>

Web servers have no respect for your roadmap. Sometimes they return 503, sometimes a connection vanishes, and sometimes the crawler has to stop halfway through a run.


**Build-along:** [Download the complete teaching lab](/assets/searchgo/searchgo-lab.zip) · [Original day 03 study notes](https://github.com/TaH00R/searchGO/blob/main/docs/day-03/study.md). The recommended readings below are study guidance, not a claim that I personally completed every source.

## 01 · Read the boring parts (they become exciting when they break)

Read [RFC 9110, Retry-After](https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.3), [AWS's backoff and jitter explanation](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/), [SQLite transactions](https://www.sqlite.org/lang_transaction.html), [SQLite atomic commit](https://www.sqlite.org/atomiccommit.html) and Stanford IR chapter 20.2. Understand transient vs permanent errors, delayed work, at-least-once processing, idempotence and transactions. None of these are peculiar to crawlers; they show up in distributed systems everywhere.

## 02 · Retries without a stampede

For transient failures, use bounded exponential backoff: `min(cap, base × 2^attempt)`. Add jitter to avoid synchronized retries. Respect applicable Retry-After values, which can be either seconds or an HTTP date. Do not retry every permanent client error forever.

```text
A: eligible now
B: eligible in 30s
C: eligible now
```

Rather than sleeping a worker for 30 seconds, requeue B with a future eligibility timestamp. Process A and C while B waits. This changes the frontier from a queue into a small scheduler.

## 03 · What if the program stops?

A memory-only frontier disappears on exit. I added a SQLite-backed frontier and JSONL recovery, grouping transactions to reduce commit overhead. Persistence costs time but lets the crawler preserve useful state. The recorded local SQLite runs reached roughly 926–1,221 pages/s; do not compare that directly with Day 2's different backend.

## 04 · Your checkpoint

Test retry classification, jitter bounds, HTTP-date parsing, eligibility, requeue and restart behaviour. Cap attempts and propagate context cancellation. The historical logs do not establish a complete interrupted 10k live crawl; crash-injection tests are a useful follow-up.

## 05 · Build an explicit retry policy

Choose a limited number of retries. Retry temporary transport errors and selected transient statuses such as 429, 502, 503 and 504. Do not retry a cancelled context, a malformed URL, forbidden access or a permanently missing page indefinitely. A body parsing error isn't a networking failure. Classify errors at the layer that knows what happened.

```go
func retryDelay(attempt int, base, cap time.Duration, rng *rand.Rand) time.Duration {
    d := base
    for i := 0; i < attempt && d < cap; i++ {
        if d > cap/2 { d = cap; break }
        d *= 2
    }
    if d > cap { d = cap }
    if d <= 0 { return 0 }
    return time.Duration(rng.Int63n(int64(d)))
}
```

This example uses full jitter in `[0,d)` and assumes positive validated durations, nonnegative attempts and a random generator owned by one scheduler. If a server supplies a valid applicable Retry-After value, respect that minimum even when it exceeds your usual backoff cap; stop or defer the crawl if that wait exceeds your policy budget. Parse decimal seconds or an HTTP date with `http.ParseTime`. Guard against duration overflow and past dates. Write table tests for `120`, a future date, an expired date, a negative value and garbage input.

The lab's scheduler has capped retry attempts and delayed eligibility, but deliberately uses a short deterministic delay for fixture testing. Implement jitter and Retry-After as an exercise, rather than mistaking the lab's toy policy for the real crawler. The code to study in SearchGO is [retry.go](https://github.com/TaH00R/searchGO/blob/main/internal/crawl/engine/retry.go) and [scheduler.go](https://github.com/TaH00R/searchGO/blob/main/internal/crawl/engine/scheduler.go).

## 06 · A scheduler is a priority queue with a clock

Keep ready jobs separate from delayed ones. A min-heap keyed by `eligibleAt` lets you find the next delayed job in O(1) and insert/remove it in O(log n). Move due jobs into the ready queue. When nothing can run, arm one timer for the earliest eligibility time. The teaching lab scans its small queue instead; this is easier to reason about, but it isn't a scalable priority queue.

Make the fake-clock test for three jobs at 0, 10 and 20 seconds. Advance the clock to 9: only the first job may run. Advance to 10: the second is eligible. Cancel while the timer is pending and check that the goroutine exits.

## 07 · Persist work without losing it

The original engine eventually used SQLite. A suggested schema for your independent implementation:

```sql
CREATE TABLE frontier (
    url TEXT PRIMARY KEY,
    state TEXT NOT NULL CHECK(state IN ('pending','inflight','done','failed')),
    attempts INTEGER NOT NULL DEFAULT 0,
    eligible_at INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX frontier_ready ON frontier(state, eligible_at);
CREATE TABLE documents (
    hash BLOB PRIMARY KEY,
    url TEXT NOT NULL,
    title TEXT NOT NULL,
    text TEXT NOT NULL
);
```

Use a transaction to claim an eligible pending task and mark it inflight, commit the fetched document and discovered URLs along with completion, and recover stale inflight tasks on restart. One easy way to keep the semantics clear is to store documents in the same SQLite transaction and export JSONL after the crawl. If you use a separate append-only JSONL file, design a crash-recovery reconciliation step: a crash between file append and database commit must neither silently lose the document nor permanently duplicate it. Exactly-once external fetching isn't guaranteed; retries may perform a GET twice. Make the storage operation idempotent.

Try the [modernc SQLite driver](https://pkg.go.dev/modernc.org/sqlite). In production, see [SQLite frontier](https://github.com/TaH00R/searchGO/blob/main/internal/crawl/frontier/sqlite.go) and [group commit](https://github.com/TaH00R/searchGO/blob/main/internal/crawl/engine/group_commit.go). Use bounded transactions; avoid holding a database write lock during a network request. Compare batch sizes and record commits, write latency and recovery cost.

## 08 · Test failure instead of hoping for success

Create a local handler which returns 503 twice and succeeds on the third request. Confirm the rest of the fixture can finish while that request is delayed. Create a 404 and assert it doesn't retry. Inject a restart after claim, after fetch and after persistence, and inspect the state after reopening the database. Verify retry attempts remain bounded across restarts.

```bash
go test -run TestCrawl -v
go test -race ./...
```

These commands cover the supplied lab; SQLite crash recovery is your extension and needs its own tests. The original project has a persistent backend, whereas this lab only writes JSONL after a successful crawl. Keep the distinction explicit in your own implementation notes.

**Exit criteria:** transient failures retry with a cap, permanent failures don't spin, eligible tasks run without waiting for ineligible ones, and your optional persistent implementation can recover without losing accepted work.

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-02/">← Previous</a><a href="/blogs/searchgo/day-04/">Next chapter →</a></nav>

