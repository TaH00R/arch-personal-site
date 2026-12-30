---
title: "One Billion Rows in Blood: A SIMD Solver Compared Across 14 Languages"
date: "2026-12-30"
description: "I wrote a One Billion Row Challenge solver in Blood, a pre-alpha language, then ported it to 13 other languages to see how much of the speed came from the language."
tags: ["Blood", "SIMD", "Performance", "Benchmarking"]
pageTitle: "One Billion Rows in Blood"
listingDescription: "One Billion Row Challenge solver in Blood, ported to 13 other languages"
categories: ["Systems", "Benchmarking"]
---

There is a language called [Blood](https://github.com/anomalyco/blood). Its README describes it as "a stupidly fast language for building anything", and a few lines later warns you that it is early pre-alpha and should not go anywhere near production.

Obviously I had to check the first part.

So I wrote a solver for the One Billion Row Challenge in it, tuned it until I ran out of ideas, and then ported the same thing to 13 other languages. Otherwise "Blood is fast" is just me reading a README back to you.

I built all of this with Claude Code, including the solver, the ports, the benchmarks and this write-up. <- (literally not true i wrote ts, jst asked it to improve the quality, why this claude taking credit, yes it did the code related work but fym writeup 💢)

<div class="stat-row">
<div><strong>1 billion</strong><span>rows, 13.8 GB of text</span></div>
<div><strong>3.26 s</strong><span>in Blood, cold from disk</span></div>
<div><strong>45 MiB</strong><span>peak memory</span></div>
<div><strong>14</strong><span>languages, same output</span></div>
</div>

## The Challenge {#challenge}

You get a text file with a billion lines that look like this:

```text measurements.txt
Managua;26.1
Upington;19.5
Louisville;14.5
Ho Chi Minh City;18.4
```

For every station, print the minimum, mean and maximum temperature, sorted by name. That's the whole problem. You could solve it in ten lines of Python and go make lunch while it runs.

The fun is in how small the budget gets. On one core, my final version spends about 15 CPU cycles on a row. In that time it has to find the semicolon, work out which station it is, parse the number and update the totals. A single mispredicted branch can cost about that much on its own.

## Cutting Up the File {#blocks}

My first version read the file into buffers with normal reads. My second mapped the whole file into memory at once, which was better, but had a silly problem: at the end, one thread had to unmap 1.4 GB by itself, and that alone took around 35 ms. The entire run is now under 70.

The version I kept cuts the file into 2 MiB blocks. Each worker takes the next block number from a shared counter, maps only that block, scans it, unmaps it and comes back for more.

<figure class="chart">
<span class="chart-title">How the work is split</span>
<span class="chart-note">12 workers, one shared counter, no locks while scanning</span>
<svg viewBox="0 0 480 330" role="img" aria-label="The file is cut into 2 MiB blocks. Workers take blocks from a shared counter, each fills its own table, and the tables are merged and sorted at the end." font-family="Inter, system-ui, sans-serif" font-size="15" fill="#cdd6f4">
<g fill="#45475a"><rect x="20" y="28" width="52" height="34" rx="4"/><rect x="76" y="28" width="52" height="34" rx="4"/><rect x="132" y="28" width="52" height="34" rx="4"/></g>
<g fill="#5b86d6"><rect x="188" y="28" width="52" height="34" rx="4"/><rect x="244" y="28" width="52" height="34" rx="4"/><rect x="300" y="28" width="52" height="34" rx="4"/></g>
<g fill="#313244"><rect x="356" y="28" width="52" height="34" rx="4"/><rect x="412" y="28" width="52" height="34" rx="4"/></g>
<g font-size="13" fill="#bac2de"><text x="102" y="18" text-anchor="middle">done</text><text x="270" y="18" text-anchor="middle">being scanned</text><text x="410" y="18" text-anchor="middle">waiting</text></g>
<g stroke="#7f849c" stroke-width="1.5" fill="none"><path d="M214 66 L92 112"/><path d="M270 66 L240 112"/><path d="M326 66 L388 112"/><path d="M92 156 V186"/><path d="M240 156 V186"/><path d="M388 156 V186"/><path d="M92 230 L210 270"/><path d="M240 230 V270"/><path d="M388 230 L270 270"/></g>
<g fill="#1e1e2e" stroke="#585b70"><rect x="30" y="114" width="124" height="42" rx="8"/><rect x="178" y="114" width="124" height="42" rx="8"/><rect x="326" y="114" width="124" height="42" rx="8"/><rect x="30" y="188" width="124" height="42" rx="8"/><rect x="178" y="188" width="124" height="42" rx="8"/><rect x="326" y="188" width="124" height="42" rx="8"/><rect x="140" y="272" width="200" height="42" rx="8"/></g>
<g text-anchor="middle"><text x="92" y="140">Worker 1</text><text x="240" y="140">Worker 2</text><text x="388" y="140">Worker 12</text><text x="92" y="214">own table</text><text x="240" y="214">own table</text><text x="388" y="214">own table</text><text x="240" y="298">merge, sort, print</text><text x="314" y="140">…</text></g>
</svg>
<figcaption>A row that crosses a block boundary belongs to the block it starts in, so nothing is counted twice.</figcaption>
</figure>

This is also why memory stays at 45 MiB for a 13.8 GB file. Each worker only has one small piece mapped at any moment.

## Eight Rows at a Time {#simd}

Inside a block, one thread runs eight cursors. Each has its own eighth of the block, and every pass of the loop moves all eight forward by one row.

<figure class="chart">
<span class="chart-title">One pass of the loop</span>
<span class="chart-note">Eight rows from eight different places, handled together</span>
<div class="lanes">
<div><small>0</small><span>Managua;<em>26.1</em></span><output>261</output></div>
<div><small>1</small><span>Upington;<em>19.5</em></span><output>195</output></div>
<div><small>2</small><span>Louisville;<em>14.5</em></span><output>145</output></div>
<div><small>3</small><span>Bata;<em>29.7</em></span><output>297</output></div>
<div><small>4</small><span>Birao;<em>19.1</em></span><output>191</output></div>
<div><small>5</small><span>Hamilton;<em>11.1</em></span><output>111</output></div>
<div><small>6</small><span>Denpasar;<em>21.7</em></span><output>217</output></div>
<div><small>7</small><span>Suva;<em>27.7</em></span><output>277</output></div>
</div>
<figcaption>The eight values on the right sit in one 256-bit register and are parsed by the same few instructions. They are stored in tenths, so there are no floats anywhere in the hot loop.</figcaption>
</figure>

Finding the semicolon is one comparison against 32 bytes. This is the real function:

```rust main.blood
priv fn semi_at(raw: simd<u8, 32>) -> u32 {
    (raw == std.simd.u8x32.splat(';')).bitmask().trailing_zeros()
}
```

Blood has SIMD vectors as ordinary types, which keeps this kind of code short. Compare all 32 bytes, squash the result into a bitmask, count the zeros.

I can't take credit for the whole idea. The eight cursors, the 32-byte name keys and the vector parsing come from studying the solver in Blood's own repository. [Further down](#different) is a list of what I do differently.

### Picking a hash that doesn't collide

Station names go into a hash table with 32,768 slots. With 413 stations you'd think collisions wouldn't matter, but usually two or three names land on a taken slot. Those names come up millions of times, and every time, the CPU guesses the branch wrong.

So each worker looks at the names it has actually seen and tries different hash seeds until none of them collide. It takes almost no time, since there are only a few hundred names. Branch misses on the 100-million-row file went from 957,000 to 38,000.

It also isn't cheating by hardcoding the station list. Give it a different file and it finds a different seed.

## Getting It Fast, One Change at a Time {#steps}

The first working version was slow. Here's every version against upstream's Blood solver, measured in the same session each time:

<figure class="chart bars-ref bars-steps" style="--label:15.5rem;--ref:61.2">
<span class="chart-title">Time compared with upstream’s solver</span>
<span class="chart-note">100 million rows. The dashed line is upstream at 100%, so shorter than that is faster.</span>
<div class="bar"><b>Plain parsing, 4 cursors</b><span><i style="--v:100.0"></i></span><output>164%</output></div>
<div class="bar"><b>Map the file instead of reading it</b><span><i style="--v:89.3"></i></span><output>146%</output></div>
<div class="bar"><b>8 cursors with SIMD, small blocks</b><span><i style="--v:63.4"></i></span><output>104%</output></div>
<div class="bar"><b>Search for a hash seed</b><span><i style="--v:62.4"></i></span><output>102%</output></div>
<div class="bar"><b>Cheaper shuffles</b><span><i style="--v:56.6"></i></span><output>93%</output></div>
<div class="bar"><b>Leaner loop</b><span><i style="--v:57.5"></i></span><output>94%</output></div>
<div class="bar"><b>Pass lanes through memory</b><span><i style="--v:54.4"></i></span><output>89%</output></div>
<div class="bar"><b>Pack the count into the value</b><span><i style="--v:56.8"></i></span><output>93%</output></div>
<div class="bar"><b>2 MiB blocks</b><span><i style="--v:54.2"></i></span><output>89%</output></div>
<div class="bar"><b>Look up displaced names in the loop</b><span><i style="--v:53.4"></i></span><output>87%</output></div>
<div class="bar"><b>Separate table for long names</b><span><i style="--v:54.8"></i></span><output>90%</output></div>
<div class="bar is-main"><b>Validate every row</b><span><i style="--v:55.6"></i></span><output>91%</output></div>
<figcaption>Each bar compares two programs from the same session, with my desktop apps open. The lookup and long-name steps are there for the harder files, not this one.</figcaption>
</figure>

Two things in there look backwards:

- **More instructions, less time.** Pulling eight numbers out of a vector one by one keeps hammering the same part of the CPU. Writing the whole vector to memory and loading the numbers back sounds dumber, but it dropped a row from 16.7 cycles to 13.
- **The last step makes it slower on purpose.** That's validation. My solver checks every row and refuses a broken file instead of printing confident nonsense. It cost about 4%, and I think it's worth it.

I also tried link-time optimisation, profile-guided builds and smaller tables. Nothing helped by more than noise, so none of it stayed.

On the standard file the lead over upstream is small. On a quiet machine it came down to 4%. The bigger difference shows up on harder data, with 10,000 different stations or very long names:

<figure class="chart">
<span class="chart-title">My solver against upstream, both in Blood</span>
<span class="chart-note">Median time in milliseconds, 15 runs each. Lower is better.</span>
<div class="chart-legend"><span>Mine</span><span>Upstream</span></div>
<div class="chart-group"><strong>100M rows, 413 stations</strong>
<div class="bar is-main"><b>Mine</b><span><i style="--v:25.2"></i></span><output>70 ms</output></div>
<div class="bar is-second"><b>Upstream</b><span><i style="--v:26.3"></i></span><output>73 ms</output></div>
</div>
<div class="chart-group"><strong>50M rows, 10,000 stations</strong>
<div class="bar is-main"><b>Mine</b><span><i style="--v:45.3"></i></span><output>126 ms</output></div>
<div class="bar is-second"><b>Upstream</b><span><i style="--v:80.0"></i></span><output>223 ms</output></div>
</div>
<div class="chart-group"><strong>20M rows, mostly long names</strong>
<div class="bar is-main"><b>Mine</b><span><i style="--v:65.2"></i></span><output>182 ms</output></div>
<div class="bar is-second"><b>Upstream</b><span><i style="--v:100.0"></i></span><output>279 ms</output></div>
</div>
<figcaption>All three files cached. From disk, on the billion-row file, the two are tied.</figcaption>
</figure>

## What's Different From Upstream's Solver {#different}

The two solvers share a lot. Both run eight cursors with SIMD, both keep names in a 32,768-slot table, both check every row, and neither uses Blood's unsafe module. So where does the gap come from?

| | Upstream | Mine |
|---|---|---|
| Piece of the file mapped at once | 32 MiB per worker | 2 MiB per worker |
| Hash | Fixed, from the first 8 bytes and the length | From the first 16 bytes, with a seed picked for the names in the file |
| Two names want the same slot | The second one always takes the slow path | It moves to the next free slot and is found from the fast loop |
| The slow path itself | Finds the end of the row first, then checks the value byte by byte | Looks at 32 bytes at once, then checks the value in one go |
| Names of 32 bytes or more | In a table shared with everything else that missed | In their own table, with a hash of the whole name |
| Getting eight values out of a vector | One lane at a time | One write to memory, then eight loads |

To see which of these matter, I built versions of my solver that do one thing upstream's way, versions that do everything except one thing upstream's way, and one that does everything upstream's way.

With 10,000 stations, that last version lands almost exactly on upstream's time, so the list above explains the gap. Most of it is one idea:

<figure class="chart bars-steps" style="--label:12.5rem">
<span class="chart-title">Where the lead comes from with 10,000 stations</span>
<span class="chart-note">Time in milliseconds, 50 million rows, cached. Lower is better.</span>
<div class="bar is-second"><b>Upstream's solver</b><span><i style="--v:100.0"></i></span><output>227 ms</output></div>
<div class="bar"><b>Mine, everything undone</b><span><i style="--v:97.8"></i></span><output>222 ms</output></div>
<div class="bar"><b>Only the faster slow path</b><span><i style="--v:70.3"></i></span><output>159 ms</output></div>
<div class="bar"><b>Only the slot lookup</b><span><i style="--v:61.6"></i></span><output>140 ms</output></div>
<div class="bar is-main"><b>Mine</b><span><i style="--v:58.1"></i></span><output>132 ms</output></div>
<figcaption>Average of the medians from two passes of 14 runs each. I was using the laptop at the time, so small gaps mean nothing.</figcaption>
</figure>

**The slot lookup** is the big one. The rows are handled in groups of eight, so one name in the wrong place sends all eight down the slow path, including the seven that were fine. With that many names, some always end up in the wrong place. Mine looks them up without leaving the fast loop.

A faster slow path gets you a lot of the way too. The two overlap, because if you rarely take the slow path, its speed stops mattering.

Here's what happened to my solver when I undid one thing at a time:

| Undone | 413 stations | 10,000 stations | Long names |
|---|---|---|---|
| Slot lookup | No clear change | 11% slower | 32-42% slower |
| Faster slow path | No clear change | No clear change | 10-12% slower |
| 2 MiB pieces | 9-11% slower | No clear change | No clear change |
| Values through memory | 7% slower | No clear change | No clear change |
| Seed search | 4-9% slower | No clear change | No clear change |
| 16-byte hash | No clear change | No clear change | No clear change |
| Long-name hash | No clear change | No clear change | **5-8% faster** |

That last row is not a typo. For long names, upstream's way of hashing only the first 16 bytes and the length beats mine on this file. Mine is the safer choice if a lot of long names start the same way, but here it just costs time.

The smaller pieces also explain the memory. On the billion-row file, mine peaks at 47 MiB, and going back to 32 MiB pieces takes it to 344.

One gap in all this: on the other two files, my "everything upstream's way" version doesn't match upstream's real time. It's slower on the standard file and faster on long names. So something else differs there that I haven't found.

None of this makes upstream's solver bad. On the standard file it's 4% behind, and on the full billion rows from disk the two are tied. Mine just falls apart less when the data gets awkward.

## Then I Ported It to 13 Other Languages {#languages}

Beating one other program says nothing about the language. For that, everyone has to run the same algorithm.

Ten of the ports do: C, C++, Rust, Zig, D, Odin, Swift, Go, C# and Julia all run the same eight-lane loop with the same tables. The other three don't, quite. Java parses its values one row at a time, JavaScript has no SIMD at all, and Python would take forever in a normal loop, so its version pushes every row through built-ins written in C.

Here are the ten compiled ones on 100 million rows, with the file already in memory:

<figure class="chart">
<span class="chart-title">100 million rows, cached</span>
<span class="chart-note">Median time in milliseconds, 25 runs each. Lower is better.</span>
<div class="bar"><b>Odin</b><span><i style="--v:82.8"></i></span><output>65.1 ms</output></div>
<div class="bar"><b>Swift</b><span><i style="--v:83.1"></i></span><output>65.3 ms</output></div>
<div class="bar"><b>C</b><span><i style="--v:83.3"></i></span><output>65.5 ms</output></div>
<div class="bar"><b>D</b><span><i style="--v:83.3"></i></span><output>65.5 ms</output></div>
<div class="bar"><b>C#</b><span><i style="--v:83.7"></i></span><output>65.8 ms</output></div>
<div class="bar is-main"><b>Blood</b><span><i style="--v:85.5"></i></span><output>67.2 ms</output></div>
<div class="bar"><b>Zig</b><span><i style="--v:86.9"></i></span><output>68.3 ms</output></div>
<div class="bar"><b>Rust</b><span><i style="--v:87.2"></i></span><output>68.5 ms</output></div>
<div class="bar"><b>C++</b><span><i style="--v:96.7"></i></span><output>76.0 ms</output></div>
<div class="bar"><b>Go</b><span><i style="--v:100.0"></i></span><output>78.6 ms</output></div>
<figcaption>413 stations, 12 threads. A gap of 2 or 3 ms here is close to noise.</figcaption>
</figure>

Eight of the ten are within about 5% of each other, and Blood is 3% behind the fastest. That is a really good result for a language at version 0.0.26. It is also a slightly boring one: once the algorithm is the same, there isn't much left for the language to do.

C beat Blood by about 7% on both of the harder files, so no, Blood is not faster than C here.

Now the actual challenge, one billion rows with nothing cached:

<figure class="chart">
<span class="chart-title">1 billion rows, cold from disk</span>
<span class="chart-note">Median time in seconds. Lower is better.</span>
<div class="bar"><b>Odin</b><span><i style="--v:6.1"></i></span><output>3.25 s</output></div>
<div class="bar"><b>Swift</b><span><i style="--v:6.1"></i></span><output>3.25 s</output></div>
<div class="bar is-main"><b>Blood</b><span><i style="--v:6.1"></i></span><output>3.26 s</output></div>
<div class="bar"><b>Rust</b><span><i style="--v:6.1"></i></span><output>3.26 s</output></div>
<div class="bar"><b>C++</b><span><i style="--v:6.2"></i></span><output>3.28 s</output></div>
<div class="bar"><b>Zig</b><span><i style="--v:6.2"></i></span><output>3.28 s</output></div>
<div class="bar"><b>C#</b><span><i style="--v:6.2"></i></span><output>3.28 s</output></div>
<div class="bar"><b>D</b><span><i style="--v:6.2"></i></span><output>3.29 s</output></div>
<div class="bar"><b>Go</b><span><i style="--v:6.2"></i></span><output>3.29 s</output></div>
<div class="bar"><b>C</b><span><i style="--v:6.2"></i></span><output>3.31 s</output></div>
<div class="bar"><b>Julia</b><span><i style="--v:6.6"></i></span><output>3.51 s</output></div>
<div class="bar"><b>Java</b><span><i style="--v:9.9"></i></span><output>5.26 s</output></div>
<div class="bar"><b>JavaScript</b><span><i style="--v:15.2"></i></span><output>8.13 s</output></div>
<div class="bar"><b>Python</b><span><i style="--v:100.0"></i></span><output>53.32 s</output></div>
<figcaption>5 runs each, 2 for Python. Java, JavaScript and Python run a different inner loop.</figcaption>
</figure>

The ten compiled versions finish within 0.06 seconds of each other. They're all waiting for my SSD. You could make the parser twice as fast and this chart would barely move.

Python takes 53 seconds, which sounds terrible until you remember that it's a billion rows in plain Python with only the standard library.

## What Broke Along the Way {#bugs}

Almost every port was correct before it was fast. Some of these were off by a *lot*:

| Language | What was wrong | What fixing it did |
|---|---|---|
| Swift | Generic SIMD operators didn't become vector instructions | 4.15 s to 0.08 s |
| Julia | Closures quietly put variables on the heap | 17.2 s to 0.57 s |
| Go | Mixing AVX and SSE code without clearing the registers | 11.1 to 4.2 billion cycles |
| Java | A slow path allocated about 120 bytes for every row | No allocation per row |
| D | Garbage-collected arrays weren't aligned for AVX2 | It stopped crashing |

The Swift one is the sneakiest. The code looked vectorised and gave the right answer. It was just 50 times slower than it should have been.

This is also why I don't trust most language benchmarks. If I had stopped at the first working Julia version, I'd be here telling you Julia is 200 times slower than C.

## How I Measured {#method}

- One laptop, with an i5-13420H and 12 threads. I closed my browser, editor and Discord, and the machine was 99.6% idle before the run.
- Times go from process start to exit, so runtimes pay for their own startup. The programs ran in shuffled order, and I report medians.
- For the billion-row runs, the file was dropped from the page cache every time.
- Every version was tested against a separate, simple Python implementation on hundreds of small files, many of them deliberately broken. All 14 also match the published answer for the billion-row file.

These are the versions I used, on 30 December 2026. Blood changes quickly, so a newer release may give different numbers.

| Language | Version |
|---|---|
| Blood | 0.0.26 |
| C, C++ | clang 23.1.7 |
| Rust | 1.100.1 |
| Zig | 0.17.1 |
| D | LDC 1.43.0 |
| Odin | dev-2026-12a |
| Swift | 6.4.4 |
| Go | 1.27.5 |
| C# | .NET 11.0.1 |
| Julia | 1.13.6 |
| Java | Temurin 27.0.1.1 |
| JavaScript | Node.js 26.15.0 |
| Python | CPython 3.14.10 |

And what this **doesn't** show: which language is fastest in general. It's one workload on one CPU, and I tuned the design in Blood first, so the ports got less attention. If you know how to make one of them faster, please do.

## So, Is Blood Fast? {#verdict}

Yes. It keeps up with C and Rust on this, and I never had to use its unsafe module to get there. Being fair, its ownership checker has known gaps, so "safe" comes with a small asterisk for now.

It's still pre-alpha and I wouldn't build anything serious on it yet. But for a language this young, that's a strong start.

The bigger lesson is that the algorithm mattered far more than the language. On the cached 100-million-row file, my first Blood version took 64% longer than upstream's solver, and the last one is ahead of it. Same language, same laptop, better ideas.

The code for all 14 versions, the tests and the raw results are here: [github.com/TaH00R/1brc-blood](https://github.com/TaH00R/1brc-blood).

And yes, Java lost to C in this one. I still stand by what I said in [the ThreadStorm post](/blogs/threadstorm/).
