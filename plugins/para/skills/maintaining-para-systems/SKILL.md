---
name: maintaining-para-systems
description: Maintains a PARA tree that already exists. Use when a PARA root exists and the user asks for a weekly review, says its inbox has filled up, has finished projects to archive, finds that the folders no longer match the project list or their actual work, or wonders whether to start over. For a directory that has not been organized yet, prefer organizing-files-with-para.
license: MIT
---

# Maintaining PARA systems

This skill assumes a root that already has `PARA.md` and the `0`–`4` skeleton.
If it does not, use `organizing-files-with-para` instead.

## The upkeep pass

Every move below goes through a plan the user has approved. Write it as
`plan-format.md` says, in the references of the sibling
`../organizing-files-with-para/` skill. Show the user the rendered version, and
only once they approve it run
`python3 "${CLAUDE_PLUGIN_ROOT}/scripts/apply.py" <root>/.para/plan-<ts>.json`.
Finish by giving the user the undo command,
`python3 "${CLAUDE_PLUGIN_ROOT}/scripts/undo.py" <manifest>`, with the manifest
path that `apply.py` reports.

1. **Archive what has finished.** Ask which projects in `PARA.md` are done, and
   whether anything in each one is reusable elsewhere before it goes cold. A
   finished project moves to `4-Archives` whole, folder and all, and leaves the
   `PARA.md` list. Do this first: it is the largest and safest move, and it
   shrinks everything after it.
2. **Sweep `0-Inbox`.** Everything there was previously undecidable, and the
   project list may have grown since. **Never treat `0-Inbox` as a root of its
   own.** `apply.py` rejects a plan whose destinations reach back up into the real
   tree, and with any other plan it builds a nested `0-Inbox/{0-Inbox,1-Projects,…}`
   skeleton and registers a second root with the guard hook. Instead:

   - List `0-Inbox`'s contents directly (`ls`, or `find <root>/0-Inbox`).
     `scan.py` will not show them: it skips the whole skeleton when scanning
     the real root.
   - Build one plan **rooted at the real root**, whose `files` entries are
     `0-Inbox/<name>` and whose destinations are the ordinary
     `1-Projects/<name>`, `2-Areas/<name>`, `3-Resources/<name>`, or
     `4-Archives/<year>`. `references/upkeep.md` has a worked example.

   The sweep is done when every item in the inbox is either in the plan or
   named to the user as still undecided. An undecided file stays where it is,
   and that is a correct answer.
3. **Report drift and let the user settle it.** Compare the folders under
   `1-Projects` with the entries in `PARA.md`, in both directions, and ask
   about every mismatch. `references/upkeep.md` says what each kind of mismatch
   usually means.

A skipped month makes the pass bigger, not the tree broken, so do not suggest
that the user has fallen behind.

## When the tree is past repair

Offer digital bankruptcy when the inbox has grown for several passes running,
when `PARA.md` no longer resembles what the user is working on, or when they
say they have lost track. It moves everything into `4-Archives/<today>` and
starts the setup again; nothing is deleted and everything stays searchable. If
they accept, follow `references/starting-over.md`.
