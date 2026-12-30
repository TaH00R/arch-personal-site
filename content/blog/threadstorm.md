---
title: "ThreadStorm: A Task Execution Engine with Priority Scheduling in Java"
date: "2026-11-04"
description: "I built a custom Java task execution engine with worker threads, priority scheduling, retries, cancellation, metrics and a terminal dashboard. Here's what I learned."
tags: ["Java", "Concurrency", "Multithreading", "Systems"]
pageTitle: "ThreadStorm"
categories: ["Java", "Concurrency"]
listingDescription: "A custom execution engine for learning about Java concurrency"
listingTags: ["Concurrency", "Java", "Multithreading"]
---

Every Java threads tutorial goes the same way. Start a thread, print something, join it, done.

Then you try to use threads for real and the questions start. What if there are a thousand tasks and four threads? What if one of them throws? What if someone wants to cancel a task that is already halfway through?

Java's answer is `ExecutorService`, and it's a good one. I wanted to know what it has to deal with, so I built my own version, called **ThreadStorm**. The easiest way to explain it is to follow a single task from start to finish.

## You submit a task {#submit}

```java Demo.java
ThreadStorm engine = new ThreadStorm(3, 10);   // 3 workers, room for 10 waiting tasks
engine.start();

TaskHandle handle = engine.submit(context -> {
    System.out.println("Running on " + context.getWorkerName());
    Thread.sleep(1000);
}, Priority.NORMAL);

engine.shutdown();
```

You immediately get a `TaskHandle` back. It's like the token at a food counter: the food isn't ready, but you can use the token to ask about it, wait for it or cancel it.

The `10` matters more than it looks. If the queue could grow forever, a fast producer would keep stuffing it until the program ran out of memory. ThreadStorm's queue has a fixed size, and by default `submit` simply waits when it's full.

## It waits in line {#scheduling}

Tasks come in four priorities: `CRITICAL`, `HIGH`, `NORMAL` and `LOW`. The most important one goes first, and ties go to whoever arrived earlier.

That has an obvious problem. If important work never stops coming, a `LOW` task waits forever. So waiting tasks slowly get promoted, one level for every five seconds in the queue:

```text a LOW task, waiting
 0 s   LOW
 5 s   NORMAL
10 s   HIGH
15 s   CRITICAL
```

It's a small rule and doesn't promise perfect fairness for every workload. It does mean that patience eventually pays off.

## A worker picks it up {#workers}

The workers are a fixed set of threads that get reused, so 100 tasks on 4 workers means 4 threads and not 100. Each one runs a loop like this, slightly simplified:

```java Worker.java
while (!isInterrupted()) {
    TaskEnvelope task = queue.take();

    if (task == null) break;                                // the engine is closing
    if (!task.getHandle().tryStart(getName())) continue;    // cancelled while waiting

    execute(task);
}
```

When the queue is empty, `take()` puts the thread to sleep with `wait()`, and a new task wakes it with `notifyAll()`. Nobody sits there spinning and burning CPU.

The line I'd point at is `tryStart`. A worker can pick up a task at the exact moment you cancel it. Both want to change its state, and only one may win. The state lives in an `AtomicReference` and changes through compare-and-set, so the loser finds out that it lost instead of overwriting the winner.

## Something goes wrong {#resilience}

**It throws.** You can give a task a retry policy:

```java
new RetryPolicy(3, 1000, 2.0);   // 3 retries, waiting about 1, 2, then 4 seconds
```

If it's still failing after the last retry, it's marked as failed and goes to the dead letter queue, so there's a record of it.

**You cancel it.** If it's still waiting, easy. If it's already running, Java has no safe way to kill code on another thread. The task has to cooperate:

```java
engine.submit(context -> {
    while (hasMoreWork()) {
        context.checkpoint();   // stops here if someone cancelled
        processNextChunk();
    }
}, Priority.NORMAL);
```

**It takes too long.** Timeouts work the same way and are noticed at the next checkpoint. A task that never reaches one can't be stopped, and I'd rather say that clearly than pretend otherwise.

## It finishes, and something else starts {#coordination}

Some tasks only make sense after others:

```java
TaskHandle download = engine.submit(context -> downloadFile(), Priority.HIGH);

engine.submitAfter(List.of(download), context -> processFile(), Priority.NORMAL);
```

The lazy way to build this is a worker that sits and waits for the download. Do that a few times and all your workers are waiting for tasks that have no worker left to run them. ThreadStorm hooks into the download's completion instead, and only submits the second task once the first has succeeded. If the download fails, `processFile` never runs.

## You watch it happen {#observability}

Once tasks were retrying, ageing and cancelling each other, a "done" message at the end wasn't enough. So there's a terminal dashboard with live pages for the workers, the queue, task history and failures. It only reads the engine's metrics, so the engine runs fine without it.

There are tests for the nasty parts too: cancellation races, shutdown, retries and a stress test. They don't prove there are no concurrency bugs left. This is the kind of code that can work ten times and break on the eleventh.

## Is it faster than Java's? {#benchmarks}

No.

<figure class="chart" style="--label:8rem">
<span class="chart-title">2,000 CPU-bound tasks</span>
<span class="chart-note">Median time in milliseconds over three runs. Lower is better.</span>
<div class="bar"><b>Sequential</b><span><i style="--v:100.0"></i></span><output>112.3 ms</output></div>
<div class="bar is-main"><b>ThreadStorm</b><span><i style="--v:37.6"></i></span><output>42.2 ms</output></div>
<div class="bar"><b>ExecutorService</b><span><i style="--v:27.9"></i></span><output>31.3 ms</output></div>
<figcaption>20,000 integer-mixing iterations per task, one warm-up run, the same number of workers for both pools.</figcaption>
</figure>

`ExecutorService` gets through about 1.35 times as many tasks per second. ThreadStorm creates a handle for every task, records metrics, updates states and works out priorities, and all of that costs something. It still finishes the batch about 2.7 times faster than a single thread.

It's a small benchmark on one machine with three runs, so don't read too much into the decimals. A proper comparison would use JMH.

## Would I use it? {#limitations}

Not in production. It lives inside one JVM, forgets everything if the process dies, and is up against a class that very smart people have been polishing for years.

What I got out of it is that starting threads is the easy part. The hard part is everything that can happen *at the same time*: a cancel during a start, a submit during a shutdown, a retry during either. Each feature was simple until it met the others.

The code is on GitHub: [TaH00R/threadstorm](https://github.com/TaH00R/threadstorm). It needs Java 17 or newer and nothing else.

Also, Java is better than C. I will not be taking questions from platze or r1ftzy at this time.
