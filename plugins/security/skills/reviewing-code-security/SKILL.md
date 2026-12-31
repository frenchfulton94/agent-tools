---
name: reviewing-code-security
description: Reviews code for security vulnerabilities against the OWASP Cheat Sheet Series, citing a specific cheatsheet for every finding. Use when the user asks for a security review, audit, or assessment of code, wants a branch or pull request checked for security issues before merge, asks whether something is safe or exploitable, or raises a specific concern like injection, XSS, CSRF, authentication, session handling, secrets, file uploads, deserialization, SSRF, or access control. Also use when the user asks how a framework wants something done securely, or asks what OWASP says about a pattern — even if they never say "security".
license: MIT
---

# Reviewing Code Security

Produce security findings that a reader can verify against a published source. Every finding cites
a specific OWASP cheatsheet and section from the corpus vendored in this skill, pinned to an
upstream commit. A finding with no citation is not a finding — it is a guess, and it belongs in the
"unverified observations" section of the report or nowhere.

## Before starting

Establish the scope, because it selects the protocol:

| Scope | Protocol |
|---|---|
| A branch, a pull request, staged changes, "what I just wrote" | Read `references/diff-review.md` |
| A repository, a directory, "audit this codebase", "is this app secure" | Read `references/baseline.md` |
| One named concern ("is this query injectable?") | Neither — retrieve the sheet and answer directly |

A baseline sweep of anything larger than a few dozen files belongs in the `security-auditor`
subagent, which reads the same references in its own context and returns only the findings.

This skill reviews. For writing new code securely, retrieve the relevant sheet and follow it — you
do not need the review protocols to do that.

## Retrieval: grep the index, then read the sheet

The corpus is roughly 620,000 tokens. Never read it whole, never glob it, and never read
`references/index.md` in full either. `scripts/build-index.ts` and `scripts/sync-owasp.ts` refresh
the corpus and play no part in a review.

1. **Detect the stack.** Lockfiles and manifests first (`package.json`, `requirements.txt`,
   `pom.xml`, `Gemfile`, `go.mod`, `*.csproj`, `Dockerfile`, `.github/workflows/`), then file
   extensions. The stack narrows which sheets apply.
2. **Grep the index** for the topic and the stack:

       rg -i "sql|injection|query" references/index.md
       rg -i "\| node" references/index.md

3. **Read the 1–3 sheets** the matching rows name, from `owasp/<Name>_Cheat_Sheet.md`.
   Three is the ceiling for a diff or single-concern review; a whole baseline audit budgets more
   (see `references/baseline.md`). If more than the budget looks relevant, the scope is too broad —
   split the review.
4. **Cite** the filename and the section heading in every finding or answer.

Files listed under `## Redirects` in the index are empty stubs. Cite the target they name instead.

If a topic has no matching row, say so in the report and mark the observation unverified. Do not
substitute recalled guidance for a citation — ungrounded advice delivered in the same voice as
sourced advice is the failure this skill exists to prevent.

## Report

Read `references/findings.md` before rating or writing anything for a diff or baseline review. It
defines the severity rubric, the header, the fields and quote rules for each finding, the ordering,
and what to say when there is nothing to report. The output is that report, and nothing before it
except one sentence naming the scope reviewed and the number of files examined. It goes in chat;
only an audit running in the `security-auditor` agent writes a file.

Report what is there: a review that finds two real problems reports two.

## Verify

Before reporting done:

- [ ] Every finding names a file and line, and a cheatsheet file and section
- [ ] Every cited filename exists under `owasp/` — a citation you did not open is a fabrication
- [ ] Every quote was confirmed present in its cited *section*, not merely somewhere in the sheet — `rg -F "<quote>" owasp/<Sheet>.md` then check the hit falls inside that section, before the finding is written, not after
- [ ] Severities follow the rubric, and any Low justified as unreachable says why
- [ ] Observations without a citation are in the unverified section, not mixed into findings
- [ ] The header records the corpus SHA and sync date from `SOURCE.json`
- [ ] A report written to a file passes `scripts/verify-citations.ts` (`references/findings.md` → *Citation check*)
