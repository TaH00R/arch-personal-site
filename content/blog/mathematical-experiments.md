---
title: "Mathematical Laboratory: 50 Interactive Simulations in JavaScript"
date: "2026-10-31"
description: "I built 50 interactive mathematical experiments to turn abstract equations into things you can see, change and break."
tags: ["Mathematics", "JavaScript", "Visualization", "Simulation"]
pageTitle: "Mathematical Laboratory"
categories: ["Mathematics", "Interactive Experiments"]
listingDescription: "Explaining mathematical visualizations."
listingTags: ["Math", "Experiments", "Research"]
---

Mathematics has a marketing problem. Someone writes down a beautiful equation, puts it in a textbook, and expects you to appreciate it while it sits there doing nothing.

I wanted to *poke* the equations. So I built 50 small simulations where you can drag things, change numbers and watch what happens. They're all at [experiments.tahoor.dev](https://experiments.tahoor.dev), and they run in the browser with nothing to install.

You could read about them here. It's more fun to open the site next to this post and try these five.

## Start two pendulums almost the same {#chaos}

Open the **double pendulum**. It's one pendulum hanging from another, and there is no randomness in it anywhere. The equations decide everything.

The page runs two of them at once, with starting angles that are nearly identical. For a while they move together. Then they drift apart, and soon they have nothing to do with each other. Make the `initial separation` slider as small as you like. It only buys you time.

That's chaos, and it isn't the same as random. You could predict it perfectly if you knew the starting angle *exactly*, and you never do.

**If you liked that:** strange attractors, where a path never repeats but never leaves its shape either.

## Refuse to switch doors {#probability}

In the **Monty Hall** problem there are three doors and one prize. You pick a door. The host, who knows where the prize is, opens a losing one and offers you a switch.

Most people feel it's 50/50 by now. It isn't:

<figure class="chart" style="--label:7rem">
<span class="chart-title">Chance of winning</span>
<span class="chart-note">Standard rules: the host always opens a losing door</span>
<div class="bar"><b>Stay</b><span><i style="--v:33.3"></i></span><output>1 in 3</output></div>
<div class="bar is-main"><b>Switch</b><span><i style="--v:66.7"></i></span><output>2 in 3</output></div>
<figcaption>Your first pick is right one time in three. The other two times, the host has just shown you where the prize is.</figcaption>
</figure>

If you don't believe it, good. The page plays hundreds of games for you and keeps score for both strategies. The numbers wobble around at first, and watching them settle is half the point. Then set it to ten doors, where the host opens eight of them, and staying suddenly feels silly.

**If you liked that:** the birthday problem, Buffon's needle and gambler's ruin, which are all rude to your intuition in different ways.

## Zoom in until you get bored {#fractals}

You won't. The **Mandelbrot set** comes from one line:

```text
zₙ₊₁ = zₙ² + c,   starting from z₀ = 0
```

Every pixel is a different `c`. Repeat the line, and if the number runs away, colour the pixel by how quickly it escaped. That's the entire recipe, and the edge keeps showing new detail. This page draws on the GPU and lets you zoom in hundreds of billions of times.

Then open the **Burning Ship**. It's the same formula, except you drop the minus signs before squaring:

```text
zₙ₊₁ = (|Re(zₙ)| + i|Im(zₙ)|)² + c
```

One small change to the rule, and you get a completely different world.

**If you liked that:** Newton fractals, which are what you get when you colour in a root-finding method.

## Make the maths wrong on purpose {#calculus}

Computers can't follow a curve smoothly. They take steps, and each step is a little off. The **numerical methods race** puts three ways of stepping on the same equation, `y′ = y`, where we know that the right answer is `eᵗ`.

Turn the number of steps down and watch them fall behind. To see why, here's the extreme case worked out by hand: a single step from 0 to 1, where the true answer is about 2.718.

<figure class="chart" style="--label:7rem">
<span class="chart-title">One big step towards e</span>
<span class="chart-note">Value at t = 1 after a single step</span>
<div class="bar"><b>Euler</b><span><i style="--v:73.6"></i></span><output>2.000</output></div>
<div class="bar"><b>Midpoint</b><span><i style="--v:92.0"></i></span><output>2.500</output></div>
<div class="bar"><b>RK4</b><span><i style="--v:99.6"></i></span><output>2.708</output></div>
<div class="bar is-main"><b>Exact</b><span><i style="--v:100"></i></span><output>2.718</output></div>
<figcaption>Runge–Kutta looks at the slope four times per step. It does more work and gets much closer.</figcaption>
</figure>

I like this one because textbooks mostly show you methods working. Seeing *how* they fail tells you when to trust them.

**If you liked that:** Fourier epicycles, which redraw your scribble using nothing but spinning circles.

## Drag a border by moving a dot {#geometry}

A **Voronoi diagram** gives every point on the screen to its nearest seed. Move one seed, and all its neighbours have to redraw their borders.

Then change what "nearest" means. Switch from Euclidean to Manhattan distance, and the same dots carve up the screen in a different way. Nothing moved, only the definition did.

**If you liked that:** the Möbius strip, hyperbolic geometry on a disk, and a travelling salesman demo that finds good routes, but not guaranteed best ones.

## The other 45 {#catalogue}

There's also prime spirals, reaction–diffusion patterns, N-body gravity, a double-slit simulation, music built from harmonics, and a universe drawn with the golden angle. I didn't try very hard to stick to a syllabus.

## What's under it {#architecture}

It's plain HTML, CSS and JavaScript, with no build step. Each experiment has its own folder with its own model, and a few shared files hold the drawing tools and the maths helpers. One simulation never depends on another, so breaking the pendulum can't break the primes.

```text
mathematical-laboratory/
├── experiments.js        the catalogue
├── shared/               canvas, controls and maths helpers
├── 01-mandelbrot/
├── 02-burning-ship/
├── ...
└── 50-mathematical-universe/
```

A lot of the details are things you only notice when they're missing. Scrolling the page doesn't drag the graph. Sound never starts by itself. If your system asks for reduced motion, animations start paused. You can step through a simulation one frame at a time, and save a picture when something pretty happens by accident.

These are still simulations, so they have limits. Fractals stop after a set number of repeats, gravity is softened so that nothing flies off to infinity, and random trials only ever *approach* the true answer. None of this replaces a proof. It just gives you a reason to want one.

The code is on GitHub: [TaH00R/mathematical-laboratory](https://github.com/TaH00R/mathematical-laboratory). Pick a page, change one number at a time, and don't blame me for the rest of your afternoon.
