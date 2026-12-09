---
title: "Day 08: From algorithm to HTTP service"
date: "2026-12-09"
description: "SearchGO engineering guide: From algorithm to HTTP service."
tags: ["Go", "Systems", "Information Retrieval"]
categories: ["SearchGO"]
highlightLanguages: ["go", "bash"]
---

<link rel="stylesheet" href="/assets/css/searchgo.css">
<script defer src="/assets/js/searchgo-data.js"></script>
<script defer src="/assets/js/searchgo-blog.js"></script>

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-07/">← Previous</a><a href="/blogs/searchgo/day-09/">Next chapter →</a></nav>

Loading a complete index for every query is a wonderful way to make the storage benchmarks irrelevant. Instead, retain an immutable engine snapshot in memory.


**Build-along:** [Download the complete teaching lab](/assets/searchgo/searchgo-lab.zip) · [Original day 08 study notes](https://github.com/TaH00R/searchGO/blob/main/docs/day-08/study.md). The recommended readings below are study guidance, not a claim that I personally completed every source.

## 01 · Reading and concepts

Read [net/http](https://pkg.go.dev/net/http), [context](https://pkg.go.dev/context), [sync/atomic](https://pkg.go.dev/sync/atomic), [Go diagnostics](https://go.dev/doc/diagnostics) and [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html). Understand request lifecycle, cancellation propagation, immutable state, atomic publication and resource admission. A search endpoint is a concurrency boundary, not just a function with JSON sprinkled on top.

## 02 · Publish a complete snapshot

```go
type Service struct {
    current atomic.Pointer[Engine]
}
func (s *Service) Publish(e *Engine) {
    s.current.Store(e)
}
```

`Engine` here represents the initialized immutable state. Construct it before publication; existing requests keep their old reference while new requests see the new snapshot. Keep cursors, heaps and query scratch state per request.

## 03 · Bound work

Use a bounded semaphore for admission. Reject excess work rather than indefinitely queueing it. Propagate request contexts into retrieval loops, check cancellation cooperatively, and discard partial results on failure. Configure deadlines and test that the server recovers after a cancelled query. Sorting may not be interruptible at every instant.

## 04 · Your checkpoint

Expose search, readiness and statistics endpoints with net/http. Load once, implement atomic reload, validate options and measure concurrent requests using a local load generator. Test snapshot publication, rejected overload and cancellation. Do not confuse network clients with admission capacity.

## 05 · Design the contract before the handler

For your lab, use `GET /search?q=go&mode=and&k=10`, `GET /ready` and `GET /` for the browser. Return `hits` (ordered ID, score, title, URL) and `count` (exact matches before truncation). The real SearchGO API has a richer schema and supports retrieval strategy and exact-count options; see [production handlers](https://github.com/TaH00R/searchGO/blob/main/internal/app/server/handlers.go). Don't make clients guess whether a count is exact. If you add pruned top-k mode, represent an unavailable count explicitly and document it.

Reject invalid mode, k outside a small bounded range, excessively long queries and unsupported options with 400. Use 503 for overload and 504 for an expired search deadline. Keep user-facing errors stable and log implementation details separately. Cap request header/read/write time and avoid serving internal reload/debug routes to untrusted clients. The teaching service is localhost-oriented and has no authentication or TLS.

## 06 · Bound shared work, not just connections

Load the index before starting the server. A pointer to the immutable snapshot is sufficient for multiple readers as long as nothing mutates its maps or slices. Every query creates its own cursors and heap. A buffered channel acts as a semaphore; acquire using a nonblocking `select` and release with `defer`. Four simultaneous searches is the lab limit; production uses configurable admission control. When capacity is exhausted, fail fast rather than collecting unlimited requests.

The lab's `search` checks context on each candidate. The reference checks during posting traversal. Add checkpoints to any longer operation you introduce. Cancellation means the request is no longer worth doing; return no partial result unless your API explicitly supports partial output. If a timeout fires during decoding, sorting or response serialization, you need to know which work can actually be interrupted. Not every operation is a cancellable boundary.

### Reload exercise

A new file must be fully decoded and validated before publication. Construct the complete engine snapshot privately, then `current.Store(next)`. Existing readers retain their original pointer. New readers obtain the replacement. If decoding fails, the previous snapshot remains untouched. Two simultaneous reloads need a defined ordering or serialization policy; memory can temporarily contain both indexes, so budget for that. The lab uses an atomic pointer but does not expose a reload route; implement a local admin-only function as an extension and test it. Production references: [reload](https://github.com/TaH00R/searchGO/blob/main/internal/app/server/reload.go), [admission](https://github.com/TaH00R/searchGO/blob/main/internal/app/server/admission.go).

## 07 · Run the service

```bash
go run . serve -out index.sglab -addr 127.0.0.1:8080
```

Open a second terminal in the lab directory:

```bash
curl "http://127.0.0.1:8080/ready"
curl "http://127.0.0.1:8080/search?q=go&mode=and&k=10"
go test -run TestHTTP -v
```

On PowerShell use `curl.exe` or `Invoke-RestMethod` if `curl` is an alias. Expected readiness `ready`, count 2 for `go`, and a 400 response for k=0. The tests also fill the permits and verify a 503. Add tests for context cancellation, valid reload, failed reload, concurrent searches across a reload and malformed options. If you expose the service beyond localhost, add authentication/authorization for administration and a threat model first.

**Exit criteria:** valid requests reuse the loaded snapshot, concurrent requests don't mutate it, invalid input has a clear response, overloaded work is bounded, and a failed replacement doesn't destroy a working service.

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-07/">← Previous</a><a href="/blogs/searchgo/day-09/">Next chapter →</a></nav>

