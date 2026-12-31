# Audit Rubric

Rate the project's memory files (all hierarchy levels together) against six criteria, then apply the pass/fail mechanics gates. Present the full report before proposing any edit.

Contents:
- [Criteria](#criteria)
- [Mechanics gates (pass/fail)](#mechanics-gates-passfail)
- [Red flags](#red-flags)
- [Report template](#report-template)

## Criteria

Rate each criterion **met**, **partial**, or **missing**, with quoted evidence. The first two matter most: they change what the agent does in nearly every session.

**Commands and workflows.**
Met: the build, test, lint, and run commands an agent needs are present, exact, and copy-pasteable, including nonstandard variants (`make test-fast`, required env vars). Partial: commands present but generic or incomplete ("run the tests"). Missing: absent, or a documented command would fail if run — verify against the repo's actual package.json/Makefile/CI config.

**Architecture clarity.**
Met: the 3–8 facts about structure an agent can't cheaply infer — where handlers/entry points live, how packages relate, what's generated vs. hand-written. Partial: incomplete, or accurate but drowned in derivable detail. Missing: absent, or a file-by-file tour that substitutes for insight.

**Non-obvious patterns and gotchas.**
Met: the environment facts that defy reasonable assumption (soft-delete filters, cross-service naming mismatches, known-broken tooling) captured one line each. Partial: some present, mixed with restatements of standard practice. Missing: none, or only generic advice.

**Conciseness.**
Met: ≤200 lines per file, one statement per bullet, no line that fails the governing test ("would removing this cause a mistake?"). Partial: some excess length, multi-clause bullets, filler ("write clean code"), or duplication within or across files. Missing: most lines fail the governing test.

**Currency.**
Met: every referenced path exists, every command runs, no references to removed tools/files/processes. Partial: one or two stale items. Missing: more than two, because staleness anywhere breeds distrust everywhere.

**Actionability.**
Met: every line concrete enough to act on without a follow-up question ("Run `npm test` before committing", "handlers live in `src/api/handlers/`"). Partial: some vague lines ("test your changes", "keep files organized", "be careful with the database"). Missing: mostly vague lines.

## Mechanics gates (pass/fail)

Independent of the ratings; any failure is a finding to fix:

- [ ] No contradictions across hierarchy levels (user vs. project vs. local) — levels concatenate, so contradictions are coin flips
- [ ] `CLAUDE.local.md`, if present, is in `.gitignore`
- [ ] Rules files intended as path-specific actually have `paths:` frontmatter (otherwise they're always-loaded memory in disguise)
- [ ] Import graph resolves: no missing targets, no cycles, depth ≤4
- [ ] No import used where lazy loading was intended (imports still load at launch)
- [ ] Universal rules live in the root file, not only in path-scoped rules (which don't survive compaction)
- [ ] Multi-agent repos: single source of truth in AGENTS.md, not divergent parallel files; if a CLAUDE.md or CLAUDE.local.md exists beside it, AGENTS.md is imported (otherwise Claude does not read it)

## Red flags

Immediate findings regardless of rating:

- Template boilerplate left uncustomized (placeholder project names, generic section stubs)
- Multi-step procedures inline (route to a skill)
- "When working in <area>..." content in the root (route to a path-scoped rule)
- "Always/never" rules where the user's real requirement is enforcement (route to a hook)
- API documentation pasted in (link it or route it)
- Duplicate guidance across levels or files (one home per fact)
- Emphasis inflation (all-caps runs, repeated MUST) substituting for clarity
- Absent essentials: a required env var, a setup step, or the test/build command a newcomer needs is missing entirely (currency's mirror — audit for what should be there and isn't, not only for what's stale)

## Report template

```markdown
# Memory audit: <repo>

Files found: <list with line counts and hierarchy level>
Total always-loaded lines: <n> (target ≤200 per file)

| Criterion | Rating | Evidence |
|---|---|---|
| Commands & workflows | met / partial / missing | <quote or gap> |
| Architecture clarity | ... | ... |
| Non-obvious patterns | ... | ... |
| Conciseness | ... | ... |
| Currency | ... | ... |
| Actionability | ... | ... |

Mechanics gates: <pass list / failures>
Red flags: <list>
Routing opportunities: <content → skill/rule/hook, one line each>

Proposed changes: <numbered diffs, each with a one-line why tied to a criterion>
```
