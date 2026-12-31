---
name: apple-performance
description: Diagnosing why an Apple app is slow or resource-hungry, and measuring it with Instruments, xctrace, signposts, and field data from MetricKit and the Organizer. Use when an app stutters, hangs, launches slowly, redraws too often, leaks or keeps growing in memory, gets terminated by the system, drains battery, writes too much to disk, or has a large binary, and when choosing an Instruments template or reading a trace. Not for whether the build succeeds or how to run tests (xcode-loop), authoring performance tests (swift-testing), writing animations (apple-animations), implementing on-device AI (apple-intelligence), GPU frame time (apple-metal), or a game's frame pacing (apple-games).
---

# Performance (diagnosis and measurement)

Scope: **why is it slow, and how do I measure it.** Whether it builds, runs, or
passes tests is xcode-loop. Authoring a performance *test* is swift-testing.
Writing the animation is apple-animations, and implementing on-device
generation is apple-intelligence — their *cost* is here. Custom instrument
authoring and CI performance gating are out of scope. GPU work goes to
apple-metal, and frame pacing to apple-games.

Read the reference for the decision at hand:
- Picking an Instruments template for a symptom, capturing traces, call trees, processor trace, OSSignposter, measurement discipline, a game's frame and tick on the CPU, a Foundation Models app's token use and latency → `references/profiling-workflow.md`
- Hangs vs hitches, the render loop, launch time, terminations, MetricKit and Organizer → `references/responsiveness-hangs-and-hitches.md`
- Excessive view updates, structural identity and `.id()`, expensive `body`, observation granularity, lazy containers → `references/swiftui-performance.md`
- Leaks vs abandoned memory, retain cycles, memory limits, battery, disk writes, app size → `references/memory-power-and-size.md`

Rules that always apply:
- **Measure before optimizing, and change one variable at a time.** A number
  produced without a baseline is not evidence. Neither is a second number
  produced after three simultaneous changes.
- **Profile a release build on a real device.** A Debug build measures the
  optimizer being off; the Simulator measures your Mac. macOS does not enforce
  memory pressure or jetsam the way iOS does, so a green Simulator gauge proves
  nothing about a device.
- **Name the symptom before picking a tool.** A hang and a hitch have different
  causes, different instruments, and different fixes. The symptom table in
  `references/profiling-workflow.md` maps each symptom to a template.
- **"No leaks" is not "no memory problem."** Leaks finds unreachable cycles.
  A growing cache or an accumulating subscription list is fully reachable, and
  invisible to it.
- **Call-tree analysis is GUI-only.** `xctrace` records and exports; ask the
  user to read the call tree in Instruments, or join the exported tables as
  `references/profiling-workflow.md` shows.
- **Check the launched `<process>` element in `xctrace export --toc` before
  trusting a trace.** `xctrace record`'s exit status reports how the target
  ended, not whether the capture worked, and `--launch` resolves by bundle ID
  rather than the path you passed.
