---
title: "Day 09: A search engine needs a search bar"
date: "2026-12-09"
description: "SearchGO engineering guide: A search engine needs a search bar."
tags: ["Go", "Systems", "Information Retrieval"]
categories: ["SearchGO"]
highlightLanguages: ["go", "bash"]
---

<link rel="stylesheet" href="/assets/css/searchgo.css">
<script defer src="/assets/js/searchgo-data.js"></script>
<script defer src="/assets/js/searchgo-blog.js"></script>

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-08/">← Previous</a><a href="/blogs/searchgo/day-10/">Next chapter →</a></nav>

After eight days I had a search engine and no search bar. An interesting approach to user experience.


**Build-along:** [Download the complete teaching lab](/assets/searchgo/searchgo-lab.zip) · [Original day 09 study notes](https://github.com/TaH00R/searchGO/blob/main/docs/day-09/study.md). The recommended readings below are study guidance, not a claim that I personally completed every source.

## 01 · Read before building the frontend

Read [Go embed](https://pkg.go.dev/embed), [MDN Fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API), [AbortController](https://developer.mozilla.org/en-US/docs/Web/API/AbortController), [textContent](https://developer.mozilla.org/en-US/docs/Web/API/Node/textContent), [WAI combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) and [Performance API](https://developer.mozilla.org/en-US/docs/Web/API/Performance_API). You don't need a UI framework for a search box. You do need asynchronous request discipline.

## 02 · Build the browser interface

Embed HTML, CSS and JavaScript using Go's embed.FS. Call the existing HTTP search API and construct results safely via DOM APIs. Only render valid HTTP(S) links. Use AbortController and request generation counters so slower old results cannot replace newer ones.

## 03 · Autocomplete and a small relevance disaster

Binary-search the sorted vocabulary for a prefix and rank completions by document frequency. My first `new yor` expansion included rare alternatives, whose high IDF scores overwhelmed the expected results. Only one of its top ten overlapped with `new york`.

Prioritizing frequent completions and filtering terms below ceil(max frequency / 10) fixed this observed case: identical top ten, 3,109 matches. This is a heuristic, not a universal spelling correction system. Group alternatives when performing AND expansion so synonyms do not become independently required terms.

## 04 · Original goal

20 warmups, 200 sequential local browser searches, 60k AG News documents. Median 3.3 ms, P95 4.7 ms, P99 5.3 ms, maximum 6.6 ms. All 200 under 20 ms. These are query-to-DOM times, not paint or remote network latency.

## 05 · Your checkpoint

Build the UI, test latest-request-wins behaviour and invalid URLs, show latency and execution options, then measure the complete browser path. A browser timing experiment is not a full UI correctness suite.

## 06 · Build the smallest usable page

The lab's `main.go` includes a small HTML page as a string; production uses embedded assets. Start the server from Day 8 and open `http://127.0.0.1:8080/`. The page should show two results for `go`. Type `go concurrency` and the result count drops to one after the debounce interval. If the UI doesn't work, inspect the browser Network panel: make sure the API returns JSON with `hits` and `count`, and confirm the HTTP status before debugging CSS for two hours.

The query function creates a new AbortController and a generation number. When input changes, invalidate the previous generation immediately, abort its request, reset a short timer and start a fresh request when typing stops. On completion, only render when the response generation is still current. Abort alone isn't a guarantee that an already resolved response can't reach your code. Combine both techniques.

Construct each result with `document.createElement` and `textContent`. If you add clickable result URLs, parse using `new URL` and allow only HTTP/HTTPS schemes. Never insert document titles as raw HTML. A crawled page can contain any text its author wants, including something which looks suspiciously like JavaScript.

## 07 · Prefix search is an index problem too

Sort vocabulary once after loading, then find the lower bound of a prefix with `sort.SearchStrings`. Walk forward while terms still share that prefix. Rank candidates by document frequency with deterministic ties, apply a cap and a reasonable scan budget. This avoids scanning the entire vocabulary for every keystroke. The lab's UI supports normal search only; autocomplete and prefix expansion are advanced exercises.

For an AND query with one incomplete token, represent alternatives as a disjunctive group. `new AND (york OR yorker)` is not `new AND york AND yorker`. Each result must satisfy every group, not every possible completion. Define how scores from alternatives combine and compare against an exact baseline. The production frequency filter fixes a measured regression for `new yor`; it doesn't prove all expansions are correct.

For accessibility, add a labelled input, a status live region, keyboard navigation, escape to dismiss suggestions, and proper combobox semantics. Test slow responses and errors with browser throttling, not just a fast connection to localhost. Production reference: [suggestions handler](https://github.com/TaH00R/searchGO/blob/main/internal/app/server/suggestions.go), [web UI](https://github.com/TaH00R/searchGO/tree/main/internal/webui).

## 08 · Measure the experience, not just the backend timer

`performance.now()` before `fetch` and after replacing the result DOM measures an application query-to-DOM interval. It does not establish actual pixel paint time, and the debounce delay may be outside this interval. Label it correctly. Run 20 warmups followed by 200 controlled sequential requests; hold corpus and query list fixed. Save raw latencies and error status, calculate median, P95 and P99 using a specified percentile rule, and report max. Avoid selecting only the fast queries from the browser console.

Test the last-request-wins invariant by delaying query A, issuing query B and allowing A to finish after B. The screen must still show B. Test titles containing `<script>` as plain text, invalid link schemes, empty results, network failures and accessibility keyboard flow. The lab's Go tests verify the root route and API; actual browser behavior needs manual or automated browser testing.

**Exit criteria:** search results appear in a browser, stale responses can't replace new ones, text is safe to render, and you can separately report API time and query-to-DOM time.

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-08/">← Previous</a><a href="/blogs/searchgo/day-10/">Next chapter →</a></nav>

