---
title: "Day 07: SGIDX: designing a binary index"
date: "2026-12-09"
description: "SearchGO engineering guide: SGIDX: designing a binary index."
tags: ["Go", "Systems", "Information Retrieval"]
categories: ["SearchGO"]
highlightLanguages: ["go", "bash"]
---

<link rel="stylesheet" href="/assets/css/searchgo.css">
<script defer src="/assets/js/searchgo-data.js"></script>
<script defer src="/assets/js/searchgo-blog.js"></script>

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-06/">← Previous</a><a href="/blogs/searchgo/day-08/">Next chapter →</a></nav>

This was my favourite day. GOB works, but it doesn't know that an inverted index consists of sorted document IDs, small frequencies and a vocabulary full of common prefixes. SGIDX is a custom layout using established compression techniques, not a newly invented compression algorithm.


**Build-along:** [Download the complete teaching lab](/assets/searchgo/searchgo-lab.zip) · [Original day 07 study notes](https://github.com/TaH00R/searchGO/blob/main/docs/day-07/study.md). The recommended readings below are study guidance, not a claim that I personally completed every source.

## 01 · Reading: the storage part isn't optional

Read [Stanford IR chapter 5, Index Compression](https://nlp.stanford.edu/IR-book/), [encoding/binary](https://pkg.go.dev/encoding/binary), [hash/crc32](https://pkg.go.dev/hash/crc32), [io.Reader](https://pkg.go.dev/io) and [Go fuzz testing](https://go.dev/doc/security/fuzz/). Read the actual [SGIDX v1 specification](https://github.com/TaH00R/searchGO/blob/main/docs/day-07/sgidx-specification.md) next. By the end of these readings you should understand endianness, variable-width integers, prefix lengths, section offsets and checksums. You don't need to write assembly or sacrifice a goat to the memory allocator.

## 02 · Delta + varint encoding

```text
Absolute IDs: 100, 105, 108, 130
Gaps:         100,   5,   3,  22
Frequencies:    2,   1,   3,   1
```

A fixed-width uint32 needs four bytes regardless of its value. Base-128 varints use seven data bits per byte and one continuation bit. 0–127 fit in one byte; 128–16,383 fit in two. Large uint32 values can take five, so the distribution matters.

```go
func appendVarint(dst []byte, v uint32) []byte {
    for v >= 128 {
        dst = append(dst, byte(v&127)|128)
        v >>= 7
    }
    return append(dst, byte(v))
}
```

The integer 300 encodes as `AC 02`: low seven bits 44, continuation set, then high group 2. Decode by masking the high bit and accumulating groups with increasing shifts. Reject truncated values and overflow. Delta decoding cumulatively adds gaps and checks ID bounds and ordering.

The four example gap-frequency pairs encode to `64 02 05 01 03 03 16 01`, eight bytes instead of 32. On AG News, 69.16% of gaps and all observed frequencies fit in one byte.

<div class="sg-compress"><label>Try sorted document IDs <input value="100, 105, 108, 130" data-ids></label><p data-compression aria-live="polite"></p></div>

## 03 · Front-coded dictionary

```text
term       prefix length  suffix
compute    0              compute
computer   7              r
computing  6              ing
```

Store shared prefix lengths and suffixes relative to the previous sorted term, plus posting counts and encoded list lengths. Decoding reconstructs terms in order. This trades direct arbitrary access for compact sequential reconstruction.

## 04 · File anatomy

```text
128-byte header → analyzer configuration → documents
                → dictionary → postings → 4-byte CRC32C
```

Magic bytes: `53 47 49 44 58 00 00 00`. Header integers are little-endian. Version and header size are at offsets 8 and 12; document, term and posting counts at 24, 32 and 40. Section offsets/lengths describe the contiguous file; complete size is at 120. Document IDs are implicit in the document table, which stores URLs, titles and lengths, not full bodies. Analyzer settings ensure queries use compatible analysis. CRC32C detects accidental corruption, not malicious tampering.

Validate section bounds, counts, prefix lengths, integer overflow and resource limits before allocating. A corrupted header should not have the authority to order several terabytes of RAM.

## 05 · Loading efficiently

Decode postings into a contiguous arena. Once list boundaries and output offsets are validated, parallel workers can write into disjoint regions. Partition by work rather than just number of terms, and avoid parallel overhead for tiny indexes. Smaller allocation counts do not automatically mean lower RSS.

<div class="sg-chart" data-chart="storage"></div>

SGIDX reduced the serialized AG News index from 16.273 MiB to 7.256 MiB (55.41%). Reader-based load fell from 82.119 to 11.137 ms, allocations from 254,421 to 160. It is still larger than the measured Lucene and Tantivy indexes; the stored features also differ.

## 06 · Your checkpoint

Write deterministic encoder/decoder round trips, malformed input tests, arena isolation tests and ranking equivalence checks. Start sequentially and only then optimize. See the [full SGIDX specification](https://github.com/TaH00R/searchGO/blob/main/docs/day-07/sgidx-specification.md).

## 07 · Build a codec in layers

The supplied teaching lab uses **SGLAB1**, a smaller independent format inspired by SGIDX. It is intentionally not byte-compatible with SGIDX. It retains the main techniques: unsigned varints, document-gap encoding, front-coded dictionary, analyzer identity and CRC32C. It omits the production fixed 128-byte header, section offsets, separately stored posting lengths, arena partitioning and parallel loading. The implementation in `codec.go` is a complete worked sequential codec you can run today. After understanding it, design the full SGIDX structure from the specification instead of calling a toy file SGIDX.

### Layer 1: unsigned integer primitives

Implement `put` and `read` with `binary.PutUvarint` and `binary.ReadUvarint`. Use the standard library as a reference even if you later specialize the common one-byte case. Test these values:

| Value | Expected bytes (hex) |
|---:|---|
| 0 | 00 |
| 127 | 7F |
| 128 | 80 01 |
| 255 | FF 01 |
| 300 | AC 02 |
| 16384 | 80 80 01 |
| 4294967295 | FF FF FF FF 0F |

A byte `80` at end of stream is truncated, not zero. A long continuation sequence may overflow uint64; additionally enforce uint32 when reading document IDs and frequencies. Before decoding into an array, validate the declared size against your resource policy and remaining bytes. Never convert an unchecked uint64 into an `int` for allocation.

### Layer 2: posting lists

Write a list length followed by gap/frequency pairs. First ID may be zero; subsequent gaps must be positive. Reconstruct IDs with a wider integer accumulator and check the result is below document count before narrowing it. Frequencies must be positive and consistent with document lengths. The frequency sum across all terms in a document must equal its token count for this lab's analysis policy. The example bytes from the first section encode four pairs; the list length is additional metadata, not included in the eight-byte calculation.

### Layer 3: terms

Sort terms by byte order. For each term, find the longest common byte prefix with its predecessor. Write that length, the suffix byte length and suffix bytes. Reconstruct by concatenating the prefix and suffix. Validate prefix length against the predecessor, term order against the previous term, nonempty terms and maximum decoded term length. Since prefixes are byte-based, they may split a UTF-8 character; the complete reconstructed term is what matters. Ensure your production analyzer and format policy agree on valid string representations.

### Layer 4: metadata and analyzer identity

Store document metadata in ID order; length-prefix title and URL, followed by token length. Save analyzer identity and configuration so the reader can reject incompatible queries or reconstruct compatible analysis. For the lab this identity is the string `unicode-lower-letters-numbers-v1`. In SGIDX it is the configuration section. Derive average document length from validated metadata rather than trusting a stray floating-point value.

### Layer 5: deterministic serialization and corruption detection

The SGLAB1 file begins with eight bytes `SGLAB1  `, then the analyzer string, document count and document records, term count and term entries, ending with four little-endian CRC32C bytes. Each string uses a varint byte length; each term entry has prefix length, suffix string, posting count and posting pairs. The checksum covers everything before the footer. Compute it with `crc32.MakeTable(crc32.Castagnoli)` and `crc32.Checksum`. CRC is not a security boundary: a malicious input can recompute the checksum, so semantic validation remains essential.

## 08 · Graduate to the actual SGIDX header

Production v1 has these fixed-width fields, all little-endian except the magic bytes:

| Offset | Bytes | Field |
|---:|---:|---|
| 0 | 8 | SGIDX magic |
| 8 | 4 | Version |
| 12 | 4 | Header size |
| 16 | 4 | Flags |
| 20 | 4 | Reserved |
| 24 | 8 | Document count |
| 32 | 8 | Term count |
| 40 | 8 | Posting count |
| 48 / 56 | 8 each | Config offset / length |
| 64 / 72 | 8 each | Documents offset / length |
| 80 / 88 | 8 each | Dictionary offset / length |
| 96 / 104 | 8 each | Postings offset / length |
| 112 | 8 | Footer offset |
| 120 | 8 | Complete file size |

This layout lets you validate all sections before accessing them. Check each `offset <= fileSize` and `length <= fileSize-offset` rather than adding offset and length without overflow checks. Verify contiguous ordering, fixed header/footer size, version, flags and counts. Read exactly the declared section lengths and reject trailing bytes. The production million-document defaults were raised to 1 GiB file size, 2M docs, 5M terms, 250M postings, 64 KiB term length and 128 MiB cumulative term bytes. Those are policy ceilings, not a promise that arbitrary allowed inputs fit in available RAM.

A suggested implementation order for the full format: first write the configuration and document sections; encode dictionary entries and independently compressed posting streams; compute section lengths; construct the header; concatenate sections; append checksum. Decode in reverse dependency order: header, integrity, config/documents, dictionary boundaries, postings. Consult the actual specification for field-level details and the [codec source](https://github.com/TaH00R/searchGO/tree/main/internal/index/codec/sgidx) for precise contracts. Use golden files and independent decoders to prevent accidental format drift.

## 09 · Why the arena matters more than a clever bit trick

A dictionary entry can retain a slice into one posting arena. Calculate total postings and prefix-sum each list's count to determine its destination range. Each worker receives a set of validated encoded ranges and disjoint output ranges. This removes per-term posting allocations and can improve locality. Expose each slice with capacity equal to its length (`arena[start:end:end]`) so appending cannot overwrite the next list. Do not publish the index until all workers finish successfully. Cancel remaining workers on failure and never expose partially decoded data.

Balance work by postings or encoded bytes, not merely vocabulary size. One frequent term can have a posting list larger than thousands of rare terms combined. Very large lists can still dominate a partition. Benchmark sequential and parallel decoding separately, record allocations and RSS, and remember the latter includes much more than allocator calls. Compression reduces disk bytes; the fully decoded in-memory index may still be several times larger.

## 10 · Test the codec as if it were hostile input

```bash
go run . index -in docs.jsonl -out index.sglab
go test -run TestCodec -v
go test -run '^$' -fuzz FuzzDecode -fuzztime=10s
```

The lab tests deterministic bytes, round-trip metadata/postings, every truncated prefix, a corrupted checksum, and a malformed analyzer even when the checksum is recomputed. Add tests for invalid prefix length, zero subsequent gap, ID overflow, frequency zero, excess postings and lengths exceeding remaining bytes. Recompute CRC on crafted malformed samples so tests exercise the decoder rather than just checksum rejection. Verify retrieval results before and after round-trip. Keep reference decoding independent of optimized decoding.

Compare Gob and your lab codec on the same `Index` with a Go benchmark. Measure file size, in-memory encode, in-memory decode, filesystem write and filesystem read separately. Include bytes allocated/op and allocations/op. Be explicit about whether the OS cache is warm; a repeated read benchmark is not a disk throughput benchmark. No claim about SGIDX's production numbers should be based on this tiny teaching lab.

**Exit criteria:** deterministic serialization, complete metadata and posting equivalence, rejection of malformed inputs, identical query results across a save/load cycle, and documented resource limits. Then try full SGIDX as the advanced exercise, rather than pretending SGLAB1 already implements it.

<nav class="sg-nav" aria-label="Chapter navigation"><a href="/blogs/searchgo/">← Series home</a><a href="/blogs/searchgo/day-06/">← Previous</a><a href="/blogs/searchgo/day-08/">Next chapter →</a></nav>

