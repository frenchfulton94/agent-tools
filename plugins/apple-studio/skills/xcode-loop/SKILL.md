---
name: xcode-loop
description: Build, test, run, and screenshot Apple-platform apps from the command line or via Xcode's MCP bridge. Use when the user asks to build or run an iOS/macOS app, run its tests, boot a simulator, capture app screenshots, or verify that a Swift change actually works.
---

# Xcode build/test/run loop

Two drive modes. Pick per session:
1. **Xcode MCP bridge** — prefer it when the `xcode` MCP server is connected and Xcode has the project open. Read `references/mcpbridge.md` to set it up or to decide between the modes.
2. **Headless CLI** — the default, and the only option in CI. Follow `references/headless-commands.md`; every command there was run on Xcode 27.

Core loop for verifying a change:
1. Discover the scheme and destination with the discovery commands. Read their names from the output rather than guessing.
2. Build, passing `-quiet`; take full logs only to diagnose a failure. Done when it exits 0. On failure, show the actual `error:` lines, not a summary of them.
3. Run the tests with a result bundle and parse it. Done when the summary's `result` is `Passed` and `failedTests` is 0.
4. If the change is UI-relevant, screenshot it: boot → bootstatus → install → launch → `simctl io booted screenshot` (iPhone Duo: pass `--display`; see `references/headless-commands.md` § 9). Done when you have looked at the image and it shows the change.

Belongs to another skill:
- *Why* something is slow — profiling, hangs, memory growth, launch time: `apple-performance`.
- The structure of a Mac target's windows, scenes, and menu bar: `apple-macos`. Building, testing, and running that target stays here.
- An external build system (cargo, CMake, make) hosted in Xcode, and attaching
  Xcode's GPU tools and Instruments to the binary it builds: `apple-metal`, its
  `cpp-and-rust.md`.
