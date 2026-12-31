---
name: organizing-files-with-para
description: Organizes a directory on disk into the PARA structure — Projects, Areas, Resources, Archives — moving files only by a plan the user has approved. Use when the user wants to organize, sort, or tidy a folder of documents such as Downloads, Documents, or the desktop, or a drive of loose files; wants PARA, Tiago Forte's method, or a second brain applied to their files; or says they cannot find anything in the mess. For a PARA tree that already exists and has drifted, prefer maintaining-para-systems. Not for source code.
license: MIT
---

# Organizing files with PARA

PARA sorts files by **how actionable they are**, not by subject:

| Folder | Holds | Test |
|---|---|---|
| `0-Inbox` | Undecided | Anything you could not place confidently |
| `1-Projects` | A goal with a deadline | Can you mark it done? |
| `2-Areas` | A standard with no end date | Would you be embarrassed if it slipped? |
| `3-Resources` | Topics of interest | Useful, but nobody is relying on you |
| `4-Archives` | Anything above, now inactive | No longer live |

## The run

Only step 6 moves files.

1. **Validate the root.** `scan.py` refuses `$HOME`, `/`, and anything above
   home. If the user names one, ask for a subdirectory instead.
2. **Scan.** `python3 "${CLAUDE_PLUGIN_ROOT}/scripts/scan.py" <dir>` emits clusters as JSON. Add
   `--metadata-only` when the user does not want anything read; it also turns
   Spotlight off, so ages come from modification time alone. `--archive-after`
   changes the age cutoff from its 12-month default. `--peek-files` (200) and
   `--peek-bytes` (8192) limit how much is read from files that matched nothing.
   When the scan reports a high `unindexed` count, or the user asks why an app
   or package was left out, read `references/macos-signals.md`.
3. **Propose the project list.** From the clusters, draft `PARA.md` at the
   root. Read `references/para-index-format.md` first: the parser silently
   ignores a heading it does not recognize. This is a proposal, because you are
   guessing at commitments.
4. **Have the user correct it, both ways.** They delete what is wrong *and add
   commitments the scan could not see*. A project with no files yet will never
   appear in a scan, and that is exactly the entry that matters most. This step
   is done when the user has answered both questions and `PARA.md` holds the
   corrected list.
5. **Re-scan, then render the plan.** Run the step-2 command again with the
   same flags; dropping `--metadata-only` here would read files the user asked
   you not to read. The first scan ran before `PARA.md` existed, so without a
   second one every confirmed commitment falls through to `4-Archives` or
   `0-Inbox`. Then read `references/plan-format.md` and write
   `.para/plan-<ts>.json` and `.para/plan-<ts>.md` from the second scan. This
   step is done when the user has the rendered plan in front of them.
6. **Apply on approval.** Run this only after the user has approved the
   rendered plan, even when they asked you to "just do it":
   `python3 "${CLAUDE_PLUGIN_ROOT}/scripts/apply.py" .para/plan-<ts>.json`.
7. **Report.** Counts moved and skipped, collisions renamed, and the undo
   command:

       python3 "${CLAUDE_PLUGIN_ROOT}/scripts/undo.py" <manifest> [--root <dir>]

   `undo.py` infers the root from the manifest's location and requires it to
   sit in `<root>/.para/`; pass `--root` explicitly otherwise.

   Say once, here, that the first apply registered this directory in
   `~/.config/para/roots`, so the guard hook now blocks deletions and
   unplanned moves inside it, and that deleting that line unregisters it. It
   is the run's only lasting change outside the directory, and the user should
   hear about it from you rather than from a denied command later.

## What you decide, and what you must not

Decide alone:
- Age-based archiving. High confidence, no list needed, usually the largest group.
- Membership in a project, area, or resource the user has already confirmed —
  but render it in the plan like everything else. The name match behind it is
  deliberately loose; see `references/plan-format.md`.

Ask the user, because neither is visible in a filesystem at any read depth.
`references/classification-tests.md` has the questions that settle each:
- Whether something is a **Project or an Area**. Projects end; areas do not.
- Whether something is an **Area or a Resource**. Responsibility versus interest.

A file that matches nothing and was used recently goes to `0-Inbox`. That is a
correct answer, not a failure — a confident wrong move costs the user far more
than an undecided file. An old one goes to `4-Archives/<year>`.

A file that matches two `PARA.md` entries goes to the first one, in the order
Projects, Areas, Resources, and the scan does not report the overlap. When two
entries could claim the same files, say so in the plan and let the user choose.

## Rules that are not negotiable

- **Never create an empty folder.** Only `0`–`4` are made up front. A
  subfolder appears only when files land in it.
- **Never delete.** Archiving is a move. The guard hook enforces this.
- **Never move without a manifest.** Always go through `apply.py`, which
  records each move so that `undo.py` can reverse it.
- **One named directory per run.**

## Depth

For the method beyond what this skill covers, check whether a
`forte-para-method` skill is installed on this machine and use it. Everything
above works without it.
