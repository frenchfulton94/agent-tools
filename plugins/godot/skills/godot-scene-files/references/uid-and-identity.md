# UID and identity

The measurements behind the move and delete rules in SKILL.md, and what each
repair can and can't do. Everything here was measured on Godot 4.7.2; the
official documentation does not state most of it.

## Contents

- [Deleting a sidecar in place: safe for `.uid`, not for `.import`](#deleting-a-sidecar-in-place-safe-for-uid-not-for-import)
- [Moving without the sidecar](#moving-without-the-sidecar)
- [Duplicate UIDs](#duplicate-uids)
- [What `--import` does and does not repair](#what---import-does-and-does-not-repair)

## Deleting a sidecar in place: safe for `.uid`, not for `.import`

**`.uid` (scripts, shaders):** the UID is derived deterministically from the
file's path, so deleting the sidecar and letting Godot reimport it regenerates
the **identical** UID. Measured directly and reproduced over six
delete-and-reimport cycles: `uid://b24e2fth3n3xk` before deleting
`player.gd.uid`, and the same `uid://b24e2fth3n3xk` every single cycle after
`godot --headless --path . --import` regenerated it, including with `.godot/`'s
UID cache wiped first. So "the `.uid` file is gone" alone is not evidence that
a reference is broken.

**`.import` (imported assets):** the UID is **not** guaranteed to come back the
same. Measured over six delete-and-reimport cycles on one texture: the UID
alternated between two different values every cycle (`uid://ypc0c31ly0bt`, then
`uid://ilysqd6ng7fg`, then back). On a scene whose `ext_resource` named the
original UID against the asset's unchanged `path=`, deleting the `.import` and
reimporting still left the scene loading and the texture resolving, because
Godot falls back to the path when the UID no longer matches. Nothing about the
asset itself is lost — what's actually at risk is a reference that resolves
*purely* by `uid://` with no path to fall back on (a bare `load("uid://…")`
call, say) — but only once the project's UID cache is genuinely cold.
`.godot/uid_cache.bin` accumulates historical UID→path mappings rather than
replacing them, so in an ongoing local session a bare `load("uid://<the old
uid>")` keeps succeeding even after the `.import` regenerated a different one —
nothing looks wrong, because `ResourceUID` still has the stale entry on hand.
The failure only surfaces on a fresh clone or a CI checkout: `.godot/` is
gitignored, so that cache doesn't exist there, and reimporting from the
committed files alone leaves `load("uid://<the old uid>")` returning `null` and
`ResourceUID.has_id()` returning `false`. A bare `uid://` load that works for
its author and fails in CI is the shape this actually takes.

## Moving without the sidecar

The file at its new path has no sidecar to carry forward, so Godot mints a
**brand new** UID for it there. Measured:

```bash
mv scripts/player.gd entities/player.gd   # scripts/player.gd.uid left behind
```

`uid://bwimerv1cyist` (the file's UID before the move) → `uid://byx1h08w7qpq8`
(a new UID minted at the new path). Every scene that named the old UID is now
broken: the old UID is orphaned (owned by nothing), the new UID is referenced
by nothing. **A plain reimport does not reconcile this** — reimporting only maps a UID to
a path, it does not merge two different UIDs that both "should" mean the
same logical file.

The identical failure hits an imported asset moved without its `.import`
sidecar. Measured: `uid://dka08b7p2ntk2` → `uid://badik1e5sp48k`.

**The fix: give the file its old UID back.** Measured on Godot 4.8, with no scene
edited:

```bash
mv scripts/player.gd.uid entities/player.gd.uid   # overwrites the newly minted one
rm -rf .godot
godot --headless --path . --import
```

Deleting `.godot/` matters: with the old cache in place, reimporting alone left
the scene broken. It holds only regenerated files. If the stranded `.uid` file is
gone, take the old UID from a scene's `ext_resource` heading, or from version
control, and write it into the new `.uid` file. Do this before anything references
the new UID.

**The fallback, once other files already use the new UID:** find
every scene that names the old UID — `reference_graph`'s `broken` list, with
`reason: "uid-not-found"` — and repoint each one by hand, either by editing
the `ext_resource` heading's `uid=`/`path=` attributes directly or by
re-adding the reference through the editor's inspector (which resolves
against the file's *current* location).

## Duplicate UIDs

`reference_graph`'s `duplicate_uids` key reports a UID that resolves to more
than one file. This typically comes from copying a file at the OS/filesystem
level (rather than through Godot's own Duplicate/Instance mechanisms) —
copying `player.gd` to `player_backup.gd` with its `.uid` sidecar copied
alongside it leaves two files both claiming the same UID, and whichever one
a `uid://` reference resolves to becomes ambiguous. Each entry lists the UID
and every path currently claiming it; the fix is to delete the sidecar from
whichever copy shouldn't own that identity and reimport, which — per the
section above — mints it a fresh UID of its own rather than reassigning the
original.

## What `--import` does and does not repair

`godot --headless --path . --import` re-scans the project and reconciles
each UID it can still find a sidecar or inline heading for, against that
file's *current* path. Concretely:

- **Does repair:** a UID whose sidecar (or, for a scene/resource, whose
  inline heading) still exists somewhere in the project, at a path different
  from where it last resolved — the exact situation left by a
  sidecar-preserving move.
- **Does not repair:** a UID with no sidecar and no inline heading anywhere
  in the project any more — there's nothing left for the reimport to find
  and reconcile. This is the state a sidecar-less move leaves the *old* UID
  in, until its sidecar is put beside the moved file.
- **Does not rewrite** other files' `path=` text to match a file's new
  location. The engine resolves through the `uid=` attribute on the same
  `ext_resource` heading, so a stale `path=` next to a correct UID is not a
  bug. It can stay until the scene itself is resaved, by the editor or by a
  tool that rewrites it explicitly.
- **Does not merge** two UIDs that a human considers "the same file" — e.g.
  the old and new UIDs left behind by a sidecar-less move. Reconciliation
  operates per-UID, not per "thing a person means by this file."
