# Plan format

Two files, same timestamp: `.para/plan-<ts>.json` drives execution,
`.para/plan-<ts>.md` is what the user reads.

## The rule that makes the gate real

Group by **decision**, never by file. A 4,000-item directory must produce a
plan with dozens of blocks, not 4,000 lines. A plan nobody reads is a
rubber stamp, and a rubber stamp is not an approval.

For each group, render `count` and up to five `samples`, never the full `files`
array.

Matching against `PARA.md` is deliberately loose: it is a "mentions" match, so
a project named "taxes" matches any path whose tokens include "taxes" —
`taxes-are-fun.pdf` included. That looseness is only acceptable because
nothing moves until a human reads the plan it produced. Render what the match
actually found, wrong hits and all, in the `samples` for that group, and leave catching
a bad match to the approval step.

## From scan clusters to plan groups

Build from the scan taken after `PARA.md` was corrected. If the user listed
commitments and it has no `project-match`, `area-match`, or `resource-match`
cluster, it is either the wrong scan or a `PARA.md` the parser could not read.

`scan.py` emits **clusters**, each keyed by `kind` (`age`, `project-match`,
`area-match`, `resource-match`, `ambiguous`, `unresolved`). Turn them into the plan's
`groups` like this.

For each cluster you decide to keep, assign a sequential `id` (`g1`, `g2`, …)
in the order the groups appear in the plan, and carry the cluster's `rule`,
`reason`, `destination`, `count`, `samples`, and `files` through **unchanged**.
Drop `kind`, which nothing downstream reads. `id` is how the Markdown plan's
headings, `apply.py`'s errors, and your final report name a group.

The `unresolved` cluster may also carry **`peek_hints`** — the content peek's
one output, a mapping of relative path to the `PARA.md` entry that file's
opened prefix mentioned (`{"Scan 2024-03-11.pdf": "client-redesign"}`). Its
files are in `0-Inbox` precisely because their *paths* matched nothing, so a
hint is the only evidence that one of them belongs somewhere else. Use it to
lift those files into a group destined for that entry, and say in the group's
`reason` that the match came from contents rather than the filename, so the
user approving the plan can weigh it accordingly. Then drop `peek_hints` from
the plan's groups, as with `kind`.

An `ambiguous` cluster holds files that entries in different sections both claim.
Its `reason` names them. When the user has chosen one, change that group's
`destination` to the chosen entry and its `reason` to say that they chose it.
Otherwise leave the group going to `0-Inbox`.

## JSON

    {
      "version": 1,
      "root": "/Users/me/Documents",
      "volume": 16777220,
      "generated": "2026-09-15T18:00:00+00:00",
      "metadata_only": false,
      "peeked": ["Scan 2024-03-11.pdf"],
      "groups": [
        {
          "id": "g1",
          "rule": "last used before 12 months ago",
          "reason": "412 files last used in 2024",
          "destination": "4-Archives/2024",
          "count": 412,
          "samples": ["a.pdf", "b.docx"],
          "files": ["a.pdf", "b.docx"]
        }
      ]
    }

All paths are relative to `root`.

## Markdown

    ## g1 — 412 files → 4-Archives/2024
    Rule: last used before 12 months ago
    Why: 412 files last used in 2024
    Examples: a.pdf, b.docx, c.png

Close with a section naming every file opened during the peek (`peeked`), so
the privacy cost is visible rather than implicit. A never-read denylist —
SSH keys, `.env` files, credentials — is enforced before `--peek-files` or
`--peek-bytes` is even consulted, and a symlink is never opened during a peek
regardless of budget. `peeked` is the complete list of what was read, and it
belongs in the plan even when it is short. If `metadata_only` is true, say so
explicitly instead of leaving `peeked` empty and unexplained.
