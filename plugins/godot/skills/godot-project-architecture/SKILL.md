---
name: godot-project-architecture
description: Decides how a Godot project is structured. Use when starting a project or reviewing how one is laid out; when choosing between a node, a scene, a script, a resource, or an autoload; when choosing signals versus direct calls, or untangling scenes that know too much about each other; and when saving game data, setting up version control, or upgrading between Godot versions. For the file format underneath scenes, use godot-scene-files; for the code inside them, use gdscript.
license: MIT
compatibility: Godot 4.x.
---

# Godot Project Architecture

## Node, script, scene, or resource

Default to the engine's own node types until something forces you off them, then
take the lightest of these that does the job:

1. **A plain node, no script**, when a built-in node already does it: a `Timer`,
   or a `Node` used only for grouping.
2. **A script with no scene**, when there's no sub-tree worth composing in the
   editor: a `class_name` helper library, an autoload's logic, a resource's
   behavior. A general-purpose tool used across projects leans script.
3. **A scene**, when more than one node cooperates, when editor composition or
   signal wiring matters, or when an arrangement is reused. A concept particular
   to *this* game leans scene. Instancing one is also faster than a script that
   builds the same tree in `_init()`.
4. **A `Resource`**, when the thing is data: no transform, no `add_child()`, no
   `_process`/`_physics_process`/`_input`. It saves to `.tres`/`.res` and its
   properties are editable in the Inspector. A node that exists only to hold
   exported fields should be a `Resource`.

Read `references/nodes-scenes-resources.md` when the choice is close, when
considering something lighter still (`RefCounted`, `Object`, or a plain
`Array`/`Dictionary`), or when registering a type with `class_name`.

## Autoloads

An autoload is the right tool only when both answers are "yes":

- **Must it outlive every scene?** If so, but nothing else needs to reach it, it
  only needs to not get freed: parent it somewhere that survives scene changes,
  or write its state to `user://` and reload it.
- **Do several unrelated systems need to reach it?** If so, but it doesn't
  outlive the current scene, pass it down instead: a signal connection, an
  exported node reference, or a `NodePath` set by the parent that owns the
  relationship.

A quest log, a dialogue system, or an input-remapping table passes both. It
manages its own state and doesn't reach into other objects' data. A "manager"
such as a global `Sound.play()` pool usually fails: it is a global variable in
disguise, and every caller then depends on one object, one bug, and one guessed
pool size. Keep the nodes in the scene that uses them.

For shared code or state without a node, `static func` with `class_name` gives a
callable library, and `static var` (Godot 4.1+) gives state shared across
instances. Neither has scene-tree membership, groups, or signals.

Every autoload is ready before the main scene's `_ready()` runs, so scene code
can rely on one without checking.

Read `references/autoloads-and-signals.md` when reviewing or arguing against a
manager autoload, when a set of nodes has to be reached as a group, or when a
bug depends on the order of `_init`, `_enter_tree`, `_ready`, and exported
values.

## Signals up, calls down

A parent may call directly into a child it owns. A child that needs something to
happen outside itself emits a signal, and whichever ancestor is listening decides
what to do. `get_parent()` or `get_node("../../HUD")` in a child is the sign that
this has been broken. A `Player` that emits `shoot(bullet, direction, location)`,
instead of spawning the bullet into "the main scene", still runs on its own and
still works after the main scene changes.

When a child needs a value from outside, the parent pushes it down: connect to
the child's signals, call a method it exposes, or set a `Callable`, node
reference, or `NodePath` on it. `references/autoloads-and-signals.md` works the
bullet example through and ranks these by how loosely they couple.

## Scene composition and the owner concept

Design every scene to be self-contained first, and add external dependencies only
when reuse demands it. When pieces are split out of one large scene later, node
paths stop resolving and editor signal connections silently break, because the
sub-scene now runs somewhere those references were not authored for.

**A node saves into a `.tscn` only if its `owner` is set to that scene's root**
(the root itself has none). A node added at runtime and parented without an
`owner` exists at runtime but is silently absent from the saved scene — verified
on Godot 4.7.2. Check `owner` first when a runtime-added node is missing from a
saved scene.

For overall tree shape, give the game an entry point (commonly a `Main` node) with
a world branch and a GUI branch beneath it. To choose between child and sibling,
ask whether deleting the parent should delete the other node too. If yes, make it
a child. If not, put it under whatever node's lifetime it actually tracks.

## Files, saves, and upgrades

- Read `references/project-organization.md` when laying out folders and naming
  files, when writing `.gitignore` or `.gdignore`, when a value might belong in
  Project Settings, or before upgrading Godot (3.x to 4.x, or one 4.x to the
  next).
- Read `references/saving-and-data.md` when persisting progress or settings: `user://`
  versus `res://`, the `Persist`-group pattern, JSON versus binary, and
  `ConfigFile`.

For the `.tscn`/`.tres` grammar and what a `.uid` or `.import` sidecar does when
it is deleted or left behind, use `godot-scene-files`. For writing the GDScript
inside a node or autoload, use `gdscript`. For running a scene headlessly or
screenshotting it to check a layout, use `godot-testing-and-debugging`.
