# Digital bankruptcy

Move everything into `4-Archives/<today's date>`, then run the setup again.
Only do this when the user has chosen it: it is still a plan, it still needs
approval, and it still writes a manifest.

## The plan itself

A bankruptcy plan is an ordinary plan, not a special case: one group (or a
few, if you split by top-level folder), `destination: 4-Archives/<today's
date>`. Follow `../../organizing-files-with-para/references/plan-format.md`
for the group schema and the sequential-`id` convention (`g1`, `g2`, …) — the
same rules apply here as to any other plan `apply.py` runs.

You choose `4-Archives/<today's date>` by hand; `scan.py` does not produce it.
Its own age-based clusters land in `4-Archives/<year-of-last-use>`, so the full
date is what tells a later reader that a folder was archived by bankruptcy
rather than by age.

## After

Re-run `organizing-files-with-para` against the same root. The scan skips
`4-Archives`, so the archived files stay out of the new plan. To bring one back,
name it in a plan by hand.
