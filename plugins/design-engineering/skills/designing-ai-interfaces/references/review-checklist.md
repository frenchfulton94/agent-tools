# Review Checklist

For reviewing an existing spec, mockup, or built screen of an AI feature.
Work through the passes in order, then report in the format at the end.

Contents:
- [Before the passes](#before-the-passes)
- [Pass 1: missing states](#pass-1-missing-states)
- [Pass 2: silent behaviour](#pass-2-silent-behaviour)
- [Pass 3: false signals](#pass-3-false-signals)
- [Pass 4: destructive paths](#pass-4-destructive-paths)
- [Pass 5: action and oversight](#pass-5-action-and-oversight)
- [Pass 6: persistence and other people](#pass-6-persistence-and-other-people)
- [Pass 7: system view](#pass-7-system-view)
- [Severity](#severity)
- [Output format](#output-format)

## Before the passes

Answer the three sizing questions from SKILL.md: what it can touch, whether
AI is the product or a feature, and how long and costly a run is. They decide
which passes apply. A read-only summariser skips pass 5. A review that
applies agent-grade scrutiny to a tone-rewrite button has misjudged the job.

Review what is there. Do not redesign, and do not report the absence of a
feature the product has no need for.

## Pass 1: missing states

Specs describe the successful answer. List which of these the design does not
show, since an absent state is the most common finding.

- Empty, with a runnable first job
- Waiting, at 1, 10, and 60 seconds
- Streaming, including the user scrolled up
- Stopped, with partial output kept
- Partial result: some items done, some failed
- Error, whose message itself says both things: what did not happen ("no
  credits were used") and what was kept ("your question is still here").
  Keeping the input silently is half of it
- Refusal: won't, can't, not allowed
- Limit reached, with reset time
- Handoff to a person
- Nothing found
- Low support or uncertain
- Waiting for approval
- Running unattended

## Pass 2: silent behaviour

Anything that changes without telling the user.

- Model, mode, or quality tier switched or downgraded
- Attachment dropped, context truncated, part of the request ignored
- Retry or fallback that spends
- Prompt rewritten before it runs
- Memory written, or widened in scope
- Armed tool or mode with no visible state once its menu closes
- Answer watered down without saying so
- Tone or behaviour changed by routing

## Pass 3: false signals

Anything that claims more than the system knows or does.

- Confidence number with no calibration
- Progress bar or step list not tied to real work
- Answer held back and then animated as if streaming
- Source list not mapped to claims, or a citation with no preview
- Standing disclaimer doing the work of a safeguard
- Success message over a partly failed job
- Control the backend cannot honour: delete, do not train, a filter
- "Verified", "secure", or "real-time" with nothing behind it
- Human-sounding name or realistic avatar implying capability it lacks
- Sparkle or colour alone carrying meaning

## Pass 4: destructive paths

- Regenerate or refine that replaces with no way back
- AI output written over human-entered content
- Edit that spills past the selection
- Bulk run with no count, sample, or undo
- Failure that clears the user's input
- Stop that discards partial output

## Pass 5: action and oversight

Only when the feature acts. See `agent-oversight.md`.

- Can the user tell what it may do unasked?
- Are the five controls (consent, delegation, gate, budget, ceiling) kept
  distinct, or folded into one switch?
- Does the approval show the exact payload, the reason it is asking, edit and
  decline at equal weight, and what undo exists?
- Is the gate before the side effect?
- Does friction scale with harm, or is every action confirmed alike?
- Is there a global "always allow" that covers irreversible actions?
- Is there a stop reachable at all times, and a record afterwards?
- What happens when content the agent reads contains instructions?
- Does anything run unattended without a persistent indicator?
- Does a timeout ever approve?

## Pass 6: persistence and other people

See `memory-and-privacy.md`.

Whenever the design remembers anything about the user, report on all three of
these, even if the spec is silent on them. Silence is the finding.

- **Visibility:** can the user see, edit, and delete each remembered item, and
  are they told at the moment something is saved?
- **Origin:** are things the user declared (instructions, profile) kept apart
  from things the system inferred, and labelled as such? A single "memory"
  that mixes both hides what was guessed.
- **Scope:** is it stated where a saved item applies (this conversation, this
  project, everywhere) and who else can see it, with the narrowest scope as
  the default?

Then:

- Is pausing memory distinct from wiping it?
- Are retention and training separate, with the default stated?
- Are people other than the user captured, and do they know?
- Does a share link expose prompts or attachments the sharer did not expect?

## Pass 7: system view

A short check that the design is not only a chat screen. For each layer, the
red flag to look for:

| Layer | Red flag |
|---|---|
| Taking input | Assumes input is clean and complete; no provenance for what came in |
| Deciding | A threshold nobody defined; unclear whether a rule, a model, or a person owns the decision |
| Producing output | Ungrounded output, no control over level of detail, no correction path |
| Interacting | No stop or rollback, a loop with no exit, no point where a person can take control |

Also ask whether chat is the right surface at all. Structured work, long
processes, and embedded features often want a table, a workflow, or an action
inside the host product.

## Severity

| Level | Meaning |
|---|---|
| Blocker | Can cause irreversible harm, loss of the user's work, spend they did not agree to, or exposure of data; or misrepresents what happened |
| Major | A common state is undesigned, or the user cannot tell what the system is doing or will do |
| Minor | Friction, inconsistency, or a convention that will date |

Rank by harm, not by how many sources mention the pattern.

## Output format

Open with one or two sentences: the sizing answers and the overall verdict.
Then the findings table, most harmful first. Describe the product in plain
terms. Leave out the names of these passes and which ones you skipped.

| # | Severity | Where | Finding | Change | Why |
|---|---|---|---|---|---|
| 1 | Blocker | Regenerate | Replaces the answer with no history | Append as a sibling with a version counter | Users stop iterating once improving can destroy a good draft |

- One row per issue. "Change" is a concrete instruction, not "consider".
- Keep "Why" to one line about the consequence for the user.
- After the table, list the missing states from pass 1 that were not already
  covered by a row.
- Note any context-dependent call where the design took a defensible position,
  so it is not mistaken for an oversight.
- If the design is sound, say so and stop. Do not pad the table.

For a review of the motion in these states, hand off to
`reviewing-animations`.
