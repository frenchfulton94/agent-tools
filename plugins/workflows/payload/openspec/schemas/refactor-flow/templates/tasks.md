**Session:** <!-- single-session | multi-session -->
**Base:** <!-- the commit before the first slice, one per repository; apply fills it -->

## 1. Guard tests (<!-- tracker reference, or local -->)
<!-- Delete this group when the guard tests already exist. -->

- [ ] 1.1 <!-- guard test --> passes against the current code

## 2. <!-- slice title --> (<!-- tracker reference, or local -->)
<!-- Blocked by: 1 -->

- [ ] 2.1 <!-- what moved -->
- [ ] 2.2 Guard tests green, no guard assertion changed

## Ship

- [ ] The old form and the replaced shallow tests are deleted
- [ ] mattpocock-skills:code-review findings resolved in one follow-up commit per slice
- [ ] code-review-and-quality run over the whole change: critical and required findings fixed
- [ ] Shipped: a PR whose body came from the pr skill, or a direct merge (say which)
- [ ] /retro offered to the human
