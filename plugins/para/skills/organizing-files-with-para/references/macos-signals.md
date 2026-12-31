# macOS signals

The scan reads four Spotlight keys per file through `mdls`. Every one can be
absent, because Spotlight indexing is off on many external and network volumes.
The scan then falls back to portable metadata and counts the file in
`unindexed`.

| Key | What the code does with it |
|---|---|
| `kMDItemLastUsedDate` | Becomes the entry's `last_used`, which drives every age decision. Preferred over mtime. |
| `kMDItemUserTags` | Collected onto the entry as `tags`. Gathered only — no clustering rule reads it yet. |
| `kMDItemWhereFroms` | Collected onto the entry as `where_from`. Gathered only, the same way. |
| `kMDItemContentTypeTree` | One of the four presence probes behind the entry's `indexed` flag. Nothing else. |

`indexed` is true when *any* of those four keys came back non-null. No other
key is read, Finder comments (`kMDItemFinderComment`) included.

## Why last-used beats mtime

mtime changes on sync, copy, restore, and cloud re-download. A folder restored
from backup has a uniformly recent mtime and a correct last-used date. Since
age-based archiving is the highest-volume rule in a typical run, the difference
decides the largest group in the plan.

## Packages are single items — but not all of them are unmovable

Package detection works the same on an unindexed volume, because it uses two
portable checks and no Spotlight:

- the directory's **name** is one of `.git`, `node_modules`, `.venv`, `venv`,
  `.tox`; or
- it is a directory whose **suffix** is one of `.app`, `.rtfd`,
  `.photoslibrary`, `.musiclibrary`, `.bundle`, `.framework`, `.pkg`,
  `.xcodeproj`, `.xcworkspace`, `.playground`.

Anything matching is **one item**, never a directory to walk into. Descending
into a package scatters it and breaks it; a dependency tree is one item by its
parent, not a subtree to sort file-by-file. The flip side of a fixed list is
that a bundle with a suffix not on it is walked into like an ordinary folder —
add it under `## Never move` in `PARA.md` if that matters for a given root.

That is a statement about *walking*, not about *moving*, and the two are not
the same set. `.app`, `node_modules`, `.git`, and anything under a `Library`
directory are never moved at all — they never enter a cluster and never
appear in a plan, because the scan skips them outright. A user-content package
like `.rtfd`, `.photoslibrary`, `.xcodeproj`, or a `.venv`/`.tox` directory is
still a single item, but it is an ordinary one: it can be archived or filed as
a whole, the same as any other file, once a rule picks it up.

## A degraded scan must be visible

When `unindexed` is high, say in the plan that the ages come from mtime alone,
so the user can judge the archive group with that in mind.
