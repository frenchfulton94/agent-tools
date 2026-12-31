---
name: swift-concurrency
description: Swift 6 concurrency correctness - actor isolation, Sendable, structured concurrency, and cancellation. Use when writing or reviewing async Swift code, fixing strict-concurrency or Sendable errors, debugging async code that deadlocks or races, designing actor boundaries (an actor or a @MainActor class), or migrating GCD, OperationQueue, callback, or Combine code to async/await.
---

# Swift concurrency

Read the reference for the problem at hand:
- Strict-concurrency errors, isolation design, Sendable, actor reentrancy, escape hatches, Thread Sanitizer → `references/strict-concurrency.md`
- Tasks, groups, cancellation, AsyncSequence and AsyncStream, wrapping a callback in a continuation → `references/structured-concurrency.md`
- Migrating GCD, semaphores, OperationQueue, Core Data contexts, Combine, or ObservableObject → `references/migration.md`

Rules that always apply:
- A strict-concurrency error is a design signal. Diagnose which isolation
  domain the data belongs to BEFORE reaching for @unchecked Sendable,
  @preconcurrency, or nonisolated(unsafe) - those are documented last resorts.
- Every spawned Task needs an owner and a cancellation story.
- Await inside an actor (or on the main actor); a synchronous wait there, such
  as a semaphore, blocks every other caller.
