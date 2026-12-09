---
title: "Day 04: Making documents searchable"
date: "2026-12-09"
description: "SearchGO engineering guide: Making documents searchable."
tags: ["Go", "Systems", "Information Retrieval"]
categories: ["SearchGO"]
highlightLanguages: ["go", "bash"]
---

<link rel="stylesheet" href="/assets/css/searchgo.css">
<script defer src="/assets/js/searchgo-data.js"></script>
<script defer src="/assets/js/searchgo-blog.js"></script>

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-03/">← Previous</a><a href="/blogs/searchgo/day-05/">Next chapter →</a></nav>

HTML is text wearing an unreasonable number of accessories. Navigation, scripts and styles aren't necessarily useful search terms. Extract content before indexing it.


**Build-along:** [Download the complete teaching lab](/assets/searchgo/searchgo-lab.zip) · [Original day 04 study notes](https://github.com/TaH00R/searchGO/blob/main/docs/day-04/study.md). The recommended readings below are study guidance, not a claim that I personally completed every source.

## 01 · What to read before touching the text

Read [Stanford IR chapter 2](https://nlp.stanford.edu/IR-book/), [Unicode normalization UAX #15](https://unicode.org/reports/tr15/), [Go strings](https://go.dev/blog/strings), [Unicode package](https://pkg.go.dev/unicode), [case folding](https://pkg.go.dev/golang.org/x/text/cases), [normalization](https://pkg.go.dev/golang.org/x/text/unicode/norm), [Snowball's English stemmer](https://snowballstem.org/algorithms/english/stemmer.html) and [Go fuzzing](https://go.dev/doc/security/fuzz/). Focus on the distinction between bytes, code points and tokens. A normalized string is not necessarily a token, and a token isn't necessarily a word.

## 02 · Analyze documents

```text
HTML → text extraction → NFC normalization → case folding
     → Unicode tokenization → optional stopwords/stemming
     → frequencies + document length + fingerprint
```

Go strings are byte sequences, so do not assume one byte equals one character. Normalize equivalent Unicode representations consistently. Apply compatible analysis to queries and documents, or the index and query engine will be speaking different dialects of the same language.

Porter2-style stemming applies rules to reduce related word forms; a stem need not be a dictionary word. Lemmatization is a different linguistic operation. Stop-word removal and stemming are configurable because they change retrieval semantics.

## 03 · Optimize only after measuring

| Workload | Before | After |
|---|---:|---:|
| Small | 95.65 µs | 40.00 µs |
| Medium | 433.86 µs | 240.02 µs |
| Large | 8.715 ms | 2.083 ms |
| Synthetic 50k | 1.621 s | 0.629 s |

I reduced repeated extraction, whitespace transformations and token allocations. The processing package reached 99.6% statement coverage at this checkpoint, with four successful 30-second fuzz campaigns. The canonical fingerprint is distinct from the persistent crawler storage hash.

## 04 · Your checkpoint

Produce tokens and counts from HTML and plain text, then test punctuation, malformed UTF-8, Unicode, empty input and query/index compatibility. Compare against a simple reference before optimizing. Read the Snowball English algorithm and Go fuzzing documentation.

## 05 · Implement a reference analyzer first

The lab's `tokenize` function is a minimal analyzer. It uses Unicode lowercasing and splits on non-letter/non-number runes. It intentionally does not implement NFC normalization, full case folding or stemming. This keeps the worked example self-contained and makes the analyzer semantics explicit.

```go
func tokenize(s string) []string {
    return strings.FieldsFunc(strings.ToLower(s), func(r rune) bool {
        return !unicode.IsLetter(r) && !unicode.IsNumber(r)
    })
}
```

For the real implementation, add NFC normalization and case folding before tokenization; preserve combining marks according to your boundary policy. Configure stemming and stopwords as separate stages. Use the exact same configuration in the query path and record it in the saved index. If you change that configuration, reindex your corpus instead of hoping the old index understands the new vocabulary.

### Why normalization has to come first

A visually identical accented character can be represented by a composed character or a base character followed by a combining mark. A byte comparison sees different strings. NFC produces a consistent canonical representation for many such pairs. Full case folding is designed for caseless matching and can differ from plain lowercasing. Avoid using an ASCII-only fast path unless you've proved it agrees with your Unicode reference on its applicable inputs.

### Porter2 is not just removing "ing"

The algorithm first handles exceptions and establishes regions (R1 and R2) using vowel/consonant boundaries. It then applies ordered suffix rules, some only when a suffix is within a particular region. Later rules remove or transform additional endings, with special handling for short words. Reading the Snowball specification is much better than inventing a chain of `TrimSuffix` calls. That approach will turn interesting words into interesting bugs.

Run small tests on `connect`, `connected`, `connecting`, `connection`; consult the actual stemmer to establish expected outputs. Don't assume every morphologically related pair maps to the same stem. In production, use the existing Snowball implementation and test the configuration instead of claiming a custom stemmer.

## 06 · Build the analyzer output contract

Use a record containing ordered tokens, a term-frequency map, processed length and a canonical-content fingerprint. Increment the document frequency only once per distinct term later, regardless of how many times it occurs in this document. For `Go, go, GO!` the minimal analyzer yields three `go` tokens, TF 3 and length 3, not three unique terms. Keep document length as the number of tokens, not the number of unique terms.

For general HTML, traverse text nodes under useful body content; skip script/style and other explicitly unwanted nodes. Insert boundaries between adjacent textual nodes rather than concatenating `hello` and `world` into `helloworld`. Decode HTML entities via the parser. Avoid applying HTML extraction to already plain-text imported datasets.

Store the normalized fingerprint separately from the raw crawl-content hash; they identify different notions of equality. Exact-content deduplication is not near-duplicate detection. More advanced approaches such as SimHash are optional later work, not part of this baseline.

## 07 · Testing and optimizing

```bash
go test -run TestTokens -v
go test -run '^$' -bench BenchmarkSearch -benchmem
```

The second command measures the lab's end-to-end retrieval, not isolated text analysis. Add your own `BenchmarkTokenize` with short, medium, long and multilingual input, and call `b.SetBytes` for throughput. Compare allocations before and after optimization. Write fuzz tests which check determinism, no panic on invalid UTF-8, and agreement between reference and optimized tokenizers on their shared domain. The production project contains analyzer and processor fuzz/benchmark tests; see [analysis](https://github.com/TaH00R/searchGO/blob/main/internal/document/analysis/analyzer.go) and [processor](https://github.com/TaH00R/searchGO/blob/main/internal/document/processor.go).

Try input with punctuation, empty strings, mixed case, numbers, accented text and emoji. For the baseline, `Go, CAFÉ! 42` gives `[go café 42]`. The NFC extension should also match decomposed accented input. A useful additional property is that every term used by query analysis can be found under exactly the same key when it occurs in an indexed document.

**Exit criteria:** tokens and frequencies are deterministic, index and query analysis agree, empty input is handled, the chosen normalization policy is documented, and benchmarks show which change actually improves processing rather than just changing its meaning.

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-03/">← Previous</a><a href="/blogs/searchgo/day-05/">Next chapter →</a></nav>

