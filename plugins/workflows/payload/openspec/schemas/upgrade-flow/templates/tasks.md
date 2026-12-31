**Session:** <!-- single-session | multi-session -->
**Base:** <!-- the commit before the first group, one per repository; apply fills it -->

## 1. Bump to <!-- version --> (<!-- tracker reference, or local -->)

- [ ] 1.1 Dependencies resolve and the project builds
- [ ] 1.2 Codemods run

## 2. <!-- surface batch --> (<!-- tracker reference, or local -->)
<!-- Blocked by: 1 -->

- [ ] 2.1 <!-- mechanical surfaces fixed, or a behavioural surface with its equivalence check passing -->

## Rollback

<!-- The revert procedure, usually the lockfile, and any point of no return. -->

## Ship

- [ ] Compatibility shims deleted
- [ ] Full suite and equivalence checks green, with no unexplained behavioural diff
- [ ] mattpocock-skills:code-review findings resolved in one follow-up commit per group
- [ ] code-review-and-quality run over the whole upgrade: the lockfile diff is explained
- [ ] Shipped: a PR whose body came from the pr skill, or a direct merge (say which)
- [ ] /retro offered to the human
