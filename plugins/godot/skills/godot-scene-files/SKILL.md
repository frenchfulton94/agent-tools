---
name: godot-scene-files
description: Works with Godot's .tscn and .tres files and the uid:// identity system underneath them. Use when a scene will not load, a resource reference is broken or orphaned, files need moving, renaming, or deleting inside a project, a .tscn needs reading or editing directly, or ext_resource and sub_resource lines, .uid files, or .import files need explaining. For writing the GDScript a scene attaches, use gdscript; for running or screenshotting a scene, use godot-testing-and-debugging.
license: MIT
compatibility: Godot 4.x. Reference diagnosis uses the bundled MCP server, which needs no Godot binary for this skill's tools.
---

# Godot Scene Files

Cross-file references in a Godot project — scene to script, scene to sub-scene,
resource to texture — resolve through the `uid://` identity system first, not
through the path string alone. The facts below were measured on Godot 4.7.2.
The official docs don't state several of them, and where the two disagree, the
measurement is what's here.

## Where a file's identity lives

| File type | Identity carrier | Where to find it |
|---|---|---|
| `.gd`, `.gdshader` | `.uid` sidecar file | `player.gd.uid`, one line, next to `player.gd` |
| Imported assets (`.png`, `.wav`, `.glb`, …) | `.import` sidecar | a `uid="uid://…"` line inside `player.png.import` |
| `.tscn`, `.tres` | inline, in the file's own opening heading | the `uid=` attribute on `[gd_scene …]` / `[gd_resource …]` |

A scene or resource carries its identity inside itself, so it can move alone.
Everything else needs its sidecar to travel with it.

## Moving a file: take the sidecar along

```bash
mv scripts/player.gd entities/player.gd
mv scripts/player.gd.uid entities/player.gd.uid
godot --headless --path . --import
```

The UID is unchanged, so every scene that references `player.gd` by UID keeps
resolving, even though its `ext_resource` heading still says
`path="res://scripts/player.gd"` until something resaves it. The same goes for
an asset and its `.import`. Moving a whole **directory** is always safe,
because every sidecar inside it moves too.

**Moving a file without its sidecar breaks every scene that names it.** Godot
mints a new UID at the new path, the old one is orphaned, and a plain reimport
does not reconcile the two. To repair it, put the old `.uid` file back beside the
script at its new path, replacing the new one, then delete `.godot/` and
reimport. No scene needs editing. `references/uid-and-identity.md` has the steps,
and the fallback for when the old UID is gone.

## Deleting a sidecar in place

This is recoverable when the file it identifies stays where it is:

- **`.uid`:** reimporting regenerates the **identical** UID, because it is
  derived from the file's path. A missing `.uid` is a nuisance, not data loss.
- **`.import`:** the UID may come back **different**. A scene that names the
  asset's unchanged `path=` keeps loading, because Godot falls back to the path.
  A reference by `uid://` alone, such as a bare `load("uid://…")`, can keep
  working for its author and break on a fresh clone or in CI. Any non-default
  import settings are lost as well.

Read `references/uid-and-identity.md` before repairing a sidecar-less move, when
a `uid://` load works locally but not in CI, or when `reference_graph` reports
`duplicate_uids`. It has the measurements behind these rules and exactly what
`--import` does and does not repair.

Read `references/import-pipeline.md` when an imported asset isn't behaving as
expected, when deciding what belongs in `.gitignore`, or when CI has to force a
reimport.

## The five sections of a `.tscn`, in file order

1. File descriptor — `[gd_scene format=3 uid="uid://…"]` (or `gd_resource`),
   always first.
2. External resources — `[ext_resource …]` blocks, links to other files.
3. Internal resources — `[sub_resource …]` blocks, resources that live inside
   this file.
4. Nodes — `[node …]` blocks, the scene tree itself.
5. Connections — `[connection …]` blocks, signal wiring.

A scene saved before Godot 4.6 also carries a `load_steps=<int>` attribute on
the file descriptor. It plays no role in loading the file, so ignore it.

## Hand-editing a `.tscn`

Read `references/tscn-format.md` before any edit beyond a scalar value. It has
the grammar of each section with worked examples, including the attributes that
trip up a hand edit (`groups=`, `node_paths=`, `unique_id=`, `binds=`).

**Safe:** changing a scalar property's value (`radius = 12.0` →
`radius = 24.0`); fixing a stale `path=` on an `ext_resource` heading once
you've confirmed which file it should now point at.

**Corrupts the project:**

- **Renumbering a resource id** (`id="1_7bt6s"` → `id="1"`) without updating
  every `ExtResource("1_7bt6s")` / `SubResource("1_7bt6s")` call site in the
  file in the same edit. A missed one silently fails to resolve.
- **Reordering internal resources or nodes.** Order is load order: a resource
  must appear *after* any internal resource it refers to. The first node must be
  the unparented scene root, and where a node has no `index=`, appearance order
  decides precedence between inherited and plain nodes.
- **Editing packed binary.** `PackedByteArray`/`PackedFloat32Array` blobs (mesh
  `vertex_data`, `index_data`, image bytes, animation `keys`) are binary encoded
  as comma-separated integers. One dropped or shifted value corrupts the decoded
  structure, and the file still parses as valid text. Regenerate these in the
  editor instead.

## Diagnosing a broken or won't-load scene

1. Run `reference_graph` on the project first, **before** opening any
   specific scene. It reports `broken` references, `orphans`, and
   `duplicate_uids` across the whole tree without needing a Godot binary.
2. **Check `parse_errors` before trusting anything else it returned.** A
   scene or resource that fails to parse is skipped, so `orphans` and `broken`
   are complete only when `parse_errors` is empty. When it isn't, both are a
   **lower bound** and can also be wrong. A file referenced only from the
   unparsable scene can be misreported as orphaned. A scene that fails to parse
   contributes no UID of its own, so another scene referencing it by UID is
   reported broken even though the target file exists. Fix what's in
   `parse_errors` and re-run until it is empty.
3. Each `broken` entry carries a `reason`. `uid-not-found` means the
   reference names a UID that no file in the project owns, the signature of a
   sidecar-less move; repair it as described above. `missing-path` means the
   reference carries no UID at all and its literal path doesn't resolve either,
   typically an older-format resource or one hand-edited down to a bare path.
4. Run `scene_tree` on the specific scene `reference_graph` flagged, to see
   which node, script, or `ext_resource` entry is at fault. It parses the file
   directly too, so it doesn't need the engine either.
5. The repair is done when `reference_graph` returns no `broken` entries and no
   `parse_errors`.

Broader project- and folder-layout conventions (where scripts and scenes
should live relative to each other, `.gdignore`, addon placement) belong to
`godot-project-architecture`, not here.
