---
title: "Day 02: Goroutines enter the chat"
date: "2026-12-09"
description: "SearchGO engineering guide: Goroutines enter the chat."
tags: ["Go", "Systems", "Information Retrieval"]
categories: ["SearchGO"]
highlightLanguages: ["go", "bash"]
---

<link rel="stylesheet" href="/assets/css/searchgo.css">
<script defer src="/assets/js/searchgo-data.js"></script>
<script defer src="/assets/js/searchgo-blog.js"></script>

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-01/">← Previous</a><a href="/blogs/searchgo/day-03/">Next chapter →</a></nav>

Network requests are mostly waiting, which means the CPU has time to do other things. A bounded worker pool lets independent origins progress concurrently without creating one goroutine for every URL on Earth.


**Build-along:** [Download the complete teaching lab](/assets/searchgo/searchgo-lab.zip) · [Original day 02 study notes](https://github.com/TaH00R/searchGO/blob/main/docs/day-02/study.md). The recommended readings below are study guidance, not a claim that I personally completed every source.

## 01 · Reading before concurrency

Read [Go pipelines and cancellation](https://go.dev/blog/pipelines), [Effective Go: concurrency](https://go.dev/doc/effective_go#concurrency), [sync](https://pkg.go.dev/sync), [context](https://pkg.go.dev/context) and [the race detector](https://go.dev/doc/articles/race_detector). Understand unbuffered vs buffered channels, who closes a channel, and why a WaitGroup doesn't protect a map. If you're coming from C++, think of goroutines as tasks scheduled over OS threads, not as a promise that every task gets its own core.

## 02 · Workers and ownership

```go
func workers(ctx context.Context, n int, jobs <-chan string, fetch func(context.Context, string)) {
    var wg sync.WaitGroup
    for range n {
        wg.Add(1)
        go func() {
            defer wg.Done()
            for {
                select {
                case <-ctx.Done():
                    return
                case url, ok := <-jobs:
                    if !ok { return }
                    fetch(ctx, url)
                }
            }
        }()
    }
    wg.Wait()
}
```

This is the basic pattern, not the complete dynamic crawler. The actual frontier must distinguish temporarily empty from finished: workers can discover new URLs while processing existing ones. Track active jobs and coordinate cancellation. Lock the seen set and ensure duplicate checking and insertion are one operation.

Per-origin pacing must be shared across workers. Sixteen independent rate limiters are not one rate limiter; they are sixteen opportunities to annoy a server.

## 03 · Measure it

| Workers | Local fixture pages/s |
|---:|---:|
| 1 | 10,103 |
| 8 | 41,870 |
| 16 | 52,340 |
| 32 | 50,502 |

This was a local 2,048-page workload, not the public internet. At 32 workers, overhead began to eat into the benefit.

## 04 · Your checkpoint

Make shared state race-safe, use cancellation, test concurrent duplicate discoveries and origin permits, then run `go test -race ./...`. Measure different worker counts on the same fixture.

## 05 · Why a normal worker pool isn't quite enough

Yesterday's graph is dynamic: fetching a job can generate more jobs. The instant a queue becomes empty is not the instant the crawl finishes. Consider this timeline:

```text
queue = [/]; active = 0
send / -> queue empty; active = 1
/ returns /a, /b -> queue has two; active = 0
send /a and /b -> queue empty; active = 2
both return -> no unseen links; active = 0
```

Only the last state is finished. A coordinator owns `seen`, the pending queue and the active count. Workers receive a URL and return a result; they do not mutate the frontier. This is the pattern used by the lab in `crawl.go`. Production SearchGO uses a richer synchronized frontier with multiple storage backends.

A tempting mistake is to let every worker push new URLs into a bounded channel while also being the only consumers of that channel. If the channel fills and all workers are trying to enqueue, nobody is available to dequeue. Everybody waits. You've successfully built a distributed staring contest.

### Coordinator pseudocode

```text
while pending is not empty OR active > 0:
    offer a job if active < workers and a job is eligible
    select:
        cancellation: cancel workers and join them
        job sent: remove job, increment active
        result received: decrement active
                         accept unseen links
                         store unique document
        timer: reconsider delayed jobs
close jobs; join workers
```

In Go, a nil channel disables a `select` case. This is useful: set the send channel to nil when there is no eligible job or the active limit has been reached. The coordinator never waits exclusively on enqueue while workers are attempting to send results. Give the result channel enough capacity for active workers and make result sends cancellable.

### Shared politeness state

Worker count controls overall concurrency. An origin gate controls concurrency and spacing per scheme/host/port. For a public crawler, have a separate state record per origin, e.g. `nextAllowed`, `inFlight`, cached robots policy. Reserve the permit while holding the origin mutex, release it when the response is finished, and don't hold the lock during network IO. Test using a fake clock rather than making every unit test sleep.

A useful scheduling exercise: let origin A permit one request per second and origin B permit two. Four workers must never turn A into four requests per second. Workers should be free to process B while A is waiting. The lab deliberately omits public-origin pacing since it owns a tiny local fixture; study the production gate before enabling real network access.

## 06 · Build and test the coordinator

Open the lab's `crawl.go`. Trace the worker loop, the nil send channel, the `active` counter, the pending list and the `seen` map. Try writing your own version with a single owner first; then compare against the solution. As a second exercise implement a mutex-protected frontier API with `PushIfUnseen`, `Claim`, `Complete` and `Close`, preserving the same termination invariant. Compare the complexity of both designs.

```bash
go run . crawl -workers 4 -in docs.jsonl
go test -race -run TestCrawl -count=10
```

The race detector needs a supported C toolchain. If unavailable, run ordinary tests now, but don't claim the race test passed. The fixture should still produce three records. The order in which workers finish is nondeterministic; the lab sorts final output by URL. On duplicate text under different URLs, the first accepted representative may still vary with completion order. A reproducible corpus needs an explicit tie policy.

Create a fixture containing 2,048 linked pages and inject a small response delay. Benchmark one, two, four, eight, sixteen and thirty-two workers. Reuse the same fixture and exclude server startup from your timed region. Count actual completed unique documents, not discovered links. Observe when throughput plateaus and when the worker pool starts spending more time coordinating than fetching. Record peak memory and errors too.

Production reference: [crawler lifecycle](https://github.com/TaH00R/searchGO/blob/main/internal/crawl/engine/lifecycle.go), [workers](https://github.com/TaH00R/searchGO/blob/main/internal/crawl/engine/worker.go), [memory frontier](https://github.com/TaH00R/searchGO/blob/main/internal/crawl/frontier/memory.go).

**Exit criteria:** cancellation joins all workers, a temporarily empty frontier doesn't terminate the crawl, concurrent duplicate discovery stores each URL once, and tests exercise the same shared paths as the concurrent benchmark.

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-01/">← Previous</a><a href="/blogs/searchgo/day-03/">Next chapter →</a></nav>

