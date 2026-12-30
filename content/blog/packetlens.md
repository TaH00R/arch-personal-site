---
title: "PacketLens: Network Latency Monitoring and Anomaly Detection in Go"
date: "2026-11-07"
description: "I built PacketLens, a network observability platform in Go, to investigate unstable college Wi-Fi and understand what was happening beneath the connection."
tags: ["Go", "Networking", "Observability", "Systems"]
pageTitle: "PacketLens"
categories: ["Systems", "Networking"]
listingDescription: "Network observability and performance monitoring tool built in Go"
listingTags: ["Go", "Networking", "Systems"]
---

My college Wi-Fi has two moods. In one, everything loads instantly. In the other, a request that took a few milliseconds a moment ago suddenly takes hundreds, pages hang, and then it all goes back to normal before you can prove anything.

"The Wi-Fi is bad" isn't something you can debug. So I built **PacketLens**, which checks the network over and over, writes down what it sees, and shows me when things went wrong.

Here it is running:

<figure class="post-video">
<video controls="" playsinline="" preload="metadata">
<source src="../../assets/videos/packetlens.mp4" type="video/mp4"/>
Your browser does not support HTML video.
<a href="../../assets/videos/packetlens.mp4">Open the PacketLens demo video</a>.
</video>
<figcaption>A walkthrough of the PacketLens dashboard.</figcaption>
</figure>

## Which part is slow? {#probes}

When a page hangs, the delay could be in several places. PacketLens times two of them separately.

The first is **DNS**, turning a name like `cloudflare.com` into an address:

```go dns-probe.go
start := time.Now()

_, err := net.LookupHost("cloudflare.com")
elapsed := time.Since(start)
```

The second is **TCP**, how long it takes to open a connection:

```go tcp-probe.go
start := time.Now()

conn, err := net.DialTimeout("tcp", "1.1.1.1:443", 5*time.Second)
elapsed := time.Since(start)
```

If lookups are slow but connections are fine, the resolver is the suspect. If it's the other way around, look at the network. Neither number is the time of a full page load, and a cached DNS answer will look suspiciously good, so I read them as clues.

The backend is in Go mostly for this part. Every probe can run in its own goroutine, so one target that takes five seconds to time out doesn't hold up the rest.

## The average is lying to you {#latency}

Say you probe a server seven times:

<figure class="chart">
<span class="chart-title">Seven connections, one after another</span>
<span class="chart-note">Latency in milliseconds, example data</span>
<div class="bar"><b>Probe 1</b><span><i style="--v:6.7"></i></span><output>12 ms</output></div>
<div class="bar"><b>Probe 2</b><span><i style="--v:7.8"></i></span><output>14 ms</output></div>
<div class="bar"><b>Probe 3</b><span><i style="--v:7.2"></i></span><output>13 ms</output></div>
<div class="bar"><b>Probe 4</b><span><i style="--v:8.3"></i></span><output>15 ms</output></div>
<div class="bar is-main"><b>Probe 5</b><span><i style="--v:100.0"></i></span><output>180 ms</output></div>
<div class="bar"><b>Probe 6</b><span><i style="--v:7.8"></i></span><output>14 ms</output></div>
<div class="bar"><b>Probe 7</b><span><i style="--v:7.2"></i></span><output>13 ms</output></div>
<figcaption>The average is 37 ms, a number that none of these seven connections came close to. The median is 14 ms.</figcaption>
</figure>

This is exactly what bad Wi-Fi feels like: fine, fine, fine, *why is nothing loading*, fine. An average smears that one spike over everything else and describes a network that doesn't exist.

So PacketLens keeps percentiles. P50 tells you what a normal probe looks like. P95 and P99 tell you how bad the slow ones get, and the slow ones are what you remember.

## Steady beats fast {#jitter}

Latency also misses how *steady* a connection is. For that there's jitter, the difference between one measurement and the one before it:

<p class="math-block">J<sub>t</sub> = |L<sub>t</sub> − L<sub>t−1</sub>|</p>

<figure class="chart">
<span class="chart-title">Jitter on two networks</span>
<span class="chart-note">Change between one probe and the next, example data</span>
<div class="chart-group"><strong>Steady</strong>
<div class="bar is-second"><b>20 → 21</b><span><i style="--v:0.8"></i></span><output>1 ms</output></div>
<div class="bar is-second"><b>21 → 19</b><span><i style="--v:1.6"></i></span><output>2 ms</output></div>
<div class="bar is-second"><b>19 → 22</b><span><i style="--v:2.5"></i></span><output>3 ms</output></div>
<div class="bar is-second"><b>22 → 20</b><span><i style="--v:1.6"></i></span><output>2 ms</output></div>
<div class="bar is-second"><b>20 → 21</b><span><i style="--v:0.8"></i></span><output>1 ms</output></div>
</div>
<div class="chart-group"><strong>Unsteady</strong>
<div class="bar is-main"><b>20 → 85</b><span><i style="--v:53.3"></i></span><output>65 ms</output></div>
<div class="bar is-main"><b>85 → 24</b><span><i style="--v:50.0"></i></span><output>61 ms</output></div>
<div class="bar is-main"><b>24 → 140</b><span><i style="--v:95.1"></i></span><output>116 ms</output></div>
<div class="bar is-main"><b>140 → 18</b><span><i style="--v:100.0"></i></span><output>122 ms</output></div>
<div class="bar is-main"><b>18 → 95</b><span><i style="--v:63.1"></i></span><output>77 ms</output></div>
</div>
<figcaption>Each bar is the gap between two neighbouring measurements.</figcaption>
</figure>

The one catch is that both measurements have to come from the same target and the same kind of probe. Subtract a DNS lookup from a TCP connection and you get a number, just not one that means anything.

## When is slow actually strange? {#anomalies}

The obvious rule is that anything over 100 ms is a problem. But 100 ms might be a disaster for one server and completely normal for another one far away.

Each target needs its own idea of normal. PacketLens keeps a rolling median, plus the median distance from that median (called MAD), and flags whatever lands too far above:

<p class="math-block">threshold = median + k × (1.4826 × MAD)</p>

`k` sets how jumpy it is. The 1.4826 is there so that MAD lines up with standard deviation on normally distributed data. I used medians because one 180 ms spike would drag a mean upwards, and the detector would then start treating spikes as normal.

The real detector does a bit more than this formula, because problems come in clumps. Three bad probes in a row are one incident, not three. PacketLens groups them into an episode with a start and a recovery, which also answers the question I had from the beginning: how long does it take to come back?

## Zero is not the same as nothing {#timeseries}

This is the bug I'd warn anyone about if they're building a dashboard.

Suppose every probe in some minute failed. What should the latency chart show? If you let missing values become 0, the chart drops to 0 ms, and the worst minute of the day looks like the fastest.

PacketLens leaves those buckets empty. A gap in the line looks a little ugly, and it's the truth. Anomalies get their own markers on top, so the line still only shows successful probes.

## How it fits together {#architecture}

```text architecture
 Next.js dashboard
        │  REST for history, WebSocket for live updates
        ▼
    Go backend      probes, statistics, anomaly detection
        │
        ▼
     SQLite         measurements and anomaly episodes
```

New measurements are pushed to the page over a WebSocket, so nobody has to keep refreshing. That connection can drop too, of course, so the dashboard has to notice and reconnect. A network monitor that silently freezes when the network breaks would be pretty embarrassing.

Besides latency and jitter, the dashboard has pages for availability, incidents, comparing DNS resolvers, exporting data, and correlations between targets. The last one is handy: if everything spikes at the same moment, it's probably your side and not theirs.

## So what's wrong with the Wi-Fi? {#whats-next}

It's still unstable. PacketLens watches the problem, it doesn't fix it. But now I have graphs, which makes complaining a lot more convincing.

Next I want to feed these measurements into a separate project that learns what trouble looks like, starting with Isolation Forest, and maybe spots a bad patch before it arrives. I'm also working on a standalone collector in Go, so that other tools can use the same data.

The code is on GitHub: [TaH00R/packetlens](https://github.com/TaH00R/packetlens).
