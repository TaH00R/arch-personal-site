---
title: "Day 01: The first crawler"
date: "2026-12-09"
description: "SearchGO engineering guide: The first crawler."
tags: ["Go", "Systems", "Information Retrieval"]
categories: ["SearchGO"]
highlightLanguages: ["go", "bash"]
---

<link rel="stylesheet" href="/assets/css/searchgo.css">
<script defer src="/assets/js/searchgo-data.js"></script>
<script defer src="/assets/js/searchgo-blog.js"></script>

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-02/">Next chapter →</a></nav>

The first day was not about ranking. It was about getting literally anything to rank. The web is a directed graph: pages are vertices, links are edges. Start from a seed, fetch it, extract links and repeat. A FIFO frontier gives a breadth-first-like traversal.


**Build-along:** [Download the complete teaching lab](/assets/searchgo/searchgo-lab.zip) · [Original day 01 study notes](https://github.com/TaH00R/searchGO/blob/main/docs/day-01/study.md). The recommended readings below are study guidance, not a claim that I personally completed every source.

## 01 · Before writing code: what to study

Spend the first part of the day on HTTP and graph traversal, not on Go project architecture. Read [Stanford IR, chapters 19 and 20](https://nlp.stanford.edu/IR-book/), [net/http](https://pkg.go.dev/net/http), [net/url](https://pkg.go.dev/net/url), [the HTML tokenizer](https://pkg.go.dev/golang.org/x/net/html) and [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309.html). From the IR book, focus on the crawler frontier and politeness, not web-scale distributed crawling yet. You should be able to explain what an HTTP response body is, why a redirect matters, and why a page may be discovered twice before either request completes.

## 02 · Build a frontier

Use a queue and a seen set. Normalize URLs conservatively, resolve relative links against their source and remove fragments. Mark a URL seen when accepting it, not after the download, or several discoveries can queue the same work.

```text
push(seed)
while frontier has work:
    url = pop()
    if scope and robots permit url:
        page = fetch(url)
        discover(page.links)
        store_if_unique(page)
```

A URL is not a document. Two URLs may serve the same bytes, so hash the content separately.

```go
func fingerprint(content []byte) [32]byte {
    return sha256.Sum256(content)
}
```

Use `net/http` with timeouts and a bounded response body, parse HTML, and write newline-delimited JSON. Keep links discoverable even if the page content is duplicate. Respect robots.txt and per-origin pacing. Test against a local fixture or a site that explicitly permits crawling.

## 03 · What happened

The first crawl stored 100 documents in 205.15 seconds. 588 URLs discovered, 101 downloaded, one duplicate. A staggering 0.49 pages per second. The good news is that it worked.

## 04 · Your checkpoint

Implement the frontier, fetcher, robots policy, extractor and JSONL store. Test duplicates, relative links, rejected content types and timeouts. Produce 100 permitted documents. Read RFC 9309 and Go's HTTP package documentation before moving on.

## 05 · Set up the build-along project

[Download the complete SearchGO teaching lab](/assets/searchgo/searchgo-lab.zip). Extract it into a separate directory, not the production SearchGO checkout. You need Go 1.23 or newer for this standard-library-only lab; the original SearchGO project requires Go 1.26. Run all commands from the extracted lab directory. The source is a worked solution, so try implementing the indicated functions yourself before looking at it. Unlike the real engine, the lab crawls only a controlled local XHTML fixture; it is not a public-web crawler. Its parser uses XML because the fixture is deliberately well-formed. Use the real HTML parser and robots policy when you graduate to public websites.

```bash
mkdir my-search
cd my-search
go mod init my-search
```

Create `crawl.go`, `index.go`, `codec.go` and `main.go` as the course progresses. The downloaded project already contains these files; don't run `go mod init` again inside that project. Keep tests alongside code. By the end of Day 9, this little engine will actually work in a browser.

### Define a stable document contract

```go
type Document struct {
    URL string `json:"url"`
    Title string `json:"title"`
    Text string `json:"text"`
}
```

Every later component consumes this contract. Store one object per line, rather than a giant JSON array. Streaming a JSONL file makes the dataset useful even before you've finished the entire crawl. Preserve provenance: don't confuse the URL with a document ID, which will be assigned later by the indexer.

### Step A: fetch one page

Build a client once and reuse it. Construct requests using `http.NewRequestWithContext`; configure a timeout, check the status before parsing, always close the response body, and use `io.LimitReader` with `limit+1` to distinguish a full body from an oversized one. Reject non-HTML responses. A response with status 404 is not a successful page just because `client.Do` returned nil error. Disable automatic redirects for your first controlled version; later revalidate scope and robots policy at every redirect target.

### Step B: extract the links

For general HTML, parse with `html.Parse` from `golang.org/x/net/html`. Walk nodes depth-first and inspect anchor elements. Resolve `href` using the document's URL, strip the fragment, reject non-HTTP schemes and userinfo, and enforce crawl scope. Don't sort query parameters or remove arbitrary paths unless you have a documented canonicalization policy. Different queries may identify different documents.

Use this graph to test your logic before you touch a real site:

```text
/  -> /a, /b
/a -> /b, /
/b -> /a
```

Exactly three distinct URLs should be accepted. If the loop never terminates, congratulations: you have invented a very small perpetual motion machine. Unfortunately, it runs on your CPU.

### Step C: frontier and storage

Keep a queue and a set. Insert into the set when accepting new work. Reusing the slice with a head index avoids repeatedly copying the entire queue; release retained references periodically if it grows large. Store content hashes separately from the URL set. Even when a document is a content duplicate, process its links first so you don't lose new discoveries.

Build a single writer using `json.Encoder.Encode`. Check writes and file close errors. Later, protect the file using atomic snapshots or append-only recovery. For Day 1, a fresh output file is enough.

### Step D: permission comes before performance

The fixture doesn't need a robots parser because you own the entire server. For general crawling, use [robotstxt](https://pkg.go.dev/github.com/temoto/robotstxt) and read the RFC's access-result rules. Fetch `/robots.txt` for each origin, cache its result, match your declared user agent, apply longest-match allow/disallow semantics and treat unavailable policy conservatively. Enforce per-origin spacing, a request budget, depth and URL limits. A page allowing crawling is not a license to republish its contents. Check the site's terms and dataset rights. Don't expose a URL-fetching endpoint to strangers: redirects, DNS changes and private-address access also need security design.

Production reference: [fetcher](https://github.com/TaH00R/searchGO/blob/main/internal/crawl/fetcher/fetcher.go), [HTML parser](https://github.com/TaH00R/searchGO/blob/main/internal/crawl/parser/parser.go), [robots policy](https://github.com/TaH00R/searchGO/blob/main/internal/crawl/robots/robots.go).

## 06 · Run it and prove it works

From the downloaded lab directory:

```bash
go run . crawl -workers 1 -in docs.jsonl
go test -run TestCrawl -v
```

Expected: `stored 3 documents`. The fixture body text is `go is fast`, `go makes concurrency easy`, and `concurrency is interesting`. IDs are not assigned yet. URLs include a randomly allocated local port. Inspect the three JSONL records; every record needs a title and a URL.

Write additional tests for a fragment link, an out-of-scope link, a duplicate body, an oversized response and a timeout. Use `httptest.NewServer` so tests don't depend on network access. For your first permitted public crawl, set a small page limit and a conservative delay. Record discovered, attempted, successful, stored and duplicate counts independently; they are not interchangeable. The real Day 1 target was 100 stored pages; the local lab proves the mechanics on three.

**Exit criteria:** the same graph always terminates, the frontier doesn't grow from cycles, every stored record decodes as JSON, and a cancelled fetch exits within its timeout.

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-02/">Next chapter →</a></nav>

