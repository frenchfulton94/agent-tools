---
name: godot-testing-and-debugging
description: Verifies that a Godot project actually works. Use when a script, shader, or scene should be run, checked, tested, or proven to work, when a change needs a screenshot, when a scene behaves wrongly at runtime, when an error message needs interpreting, when writing unit tests with GUT or gdUnit4, or when finding what is slow with the profiler. For what the error means about the code itself, use gdscript; for what it means about the scene file, use godot-scene-files.
license: MIT
compatibility: Godot 4.x on PATH or at GODOT_BIN. Screenshots and shader checking need a display. GUT and gdUnit4 are optional project addons and are never assumed installed.
---

# Godot Testing and Debugging

The facts below were measured on Godot 4.7.2, and several of them contradict what
the engine's own exit code or the obvious CLI invocation would tell you.

## Read the diagnostics, never the exit code

`--check-only` exits `0` whether the script parses cleanly or not, and a scene
that throws a runtime error every frame still exits `0` when its frame budget
runs out. A wrapper that checks `$?` reports broken code as fine. The evidence is
on stderr, one line per error:

```
SCRIPT ERROR: Parse Error: Cannot assign a value of type "String" as "int".
          at: GDScript::reload (res://broken.gd:5)
```

Read stderr, or the diagnostics that `check_script` and `run_scene` return, which
come from it.

## Check shaders and pixels under a real renderer

`--headless` installs a dummy rendering server. There is no headless screenshot
(`get_viewport().get_texture()` returns null), and **no shader is compiled**:
`load()` on a `.gdshader` with two compile errors returns a non-null `Shader` and
prints nothing on either stream. A headless shader check, the obvious way to run
one in CI, therefore passes a shader that cannot compile at all. Use
`check_shader`, which needs a display.

Compilation also stops at the first error, so fixing a shader is iterative: fix
the reported line, recompile, and see what was hiding behind it.

## The verify ladder — cheapest first

Run these in order and stop at the first one that finds the problem. A script
that fails to parse doesn't need a screenshot to explain why a scene is blank.

1. **`check_script`** (~130–150 ms, no display needed) — parse and type
   errors in one `.gd` file.
2. **`run_scene`**, headless — logic and runtime errors static checking can't
   catch. Each diagnostic gives the crash site and a `backtrace` of the callers
   behind it. `timed_out: true` means the scene never quit within its frame
   budget, not that it ran cleanly.
3. **`screenshot_scene`** — what a scene actually renders. Needs a display.
   Check the returned `pixel`, the center pixel's `(r, g, b)`, against what you
   expect: a blank capture and a real one can have nearly the same file size.
4. **`check_shader`** — whether a `.gdshader` compiles. Needs a display. An
   empty list means it compiled; a compile that timed out raises
   `ShaderCheckTimedOut` instead.

A change is verified when every rung that applies to it has run and returned no
error: rungs 1 and 2 for a script or scene, 3 for anything visual, 4 for a
shader. If a rung could not run, for example with no display, say which.

Read `references/verify-loop.md` for the exact call and arguments of each rung,
sample output to compare yours against, and the CLI equivalents to use when the
MCP tools aren't available.

## Unit tests

`check_script` plus `run_scene` needs no addon and answers most "does it work"
questions. Reach for GUT or gdUnit4 only when the project already has one, or
when the user asks for unit tests. Then read `references/test-frameworks.md`,
which covers installing either, a first test, running headless in CI, and
choosing between them.

## Reading what the engine says

- **`SCRIPT ERROR`** — a GDScript-level failure: parse error, type error, or a
  runtime exception raised inside a script.
- **`SHADER ERROR`** — a shader compile failure, only ever emitted under a real
  renderer.
- **`ERROR`** — a generic engine-level failure, such as a resource that couldn't
  be loaded at all. Its `at:` frame is often in engine code rather than in the
  file that triggered it.
- **`WARNING`** — non-fatal; still worth reading. A stale UID reference in a
  scene reports here.

Every diagnostic carries an `at: <function> (<location>:<line>)` frame
immediately after it. **Only a `res://...` location names a file in the
project.** Something like
`at: load (modules/gdscript/gdscript_resource_format.cpp:46)` is a line in the
engine's own C++ source, not a file you can open or fix. The MCP tools return a
`null` file and line for those.

## The debugger, the profiler, and logs

Read `references/debugging-and-profiling.md` when something is slow, when you need
breakpoints or the expression evaluator, when graphing a custom performance
monitor, when looking for the project's log file or a crash backtrace, or for the
`--debug-*` flags that draw collisions, paths, and navigation in a running scene.

For what a diagnostic means about the script's own code (a warning name, a
type error's fix), use `gdscript`. For what it means about the scene file
that failed to load in the first place (a broken `uid://`, a corrupt
`.tscn`), use `godot-scene-files`.
