# Trigger battery and behaviour cases

For maintainers. Rerun after editing this skill's description or body.

## Trigger battery

Give a clean-context agent the **descriptions only** of this plugin's eight
skills plus the distractors below, one query at a time, and ask which single
skill applies or "none". Routing across the whole plugin is covered by
`../../design-engineering/evals/routing.md`; this battery is the fuller set
for this skill.

Distractors: `improving-prompts` (prompt text), `claude-api` (calling a model),
`authoring-subagents` (agent definitions), `bits-ui` (component wiring),
`apple-intelligence` (Apple's on-device model APIs).

### Should trigger (12)

| # | Query |
| --- | --- |
| T1 | "Design the composer for our assistant. We have web search, file upload and three models." |
| T2 | "How should we show tool calls in the chat thread?" |
| T3 | "Our agent sent an email without asking. What should the approval flow look like?" |
| T4 | "Review this spec for our chat screen before we build it." |
| T5 | "Users don't trust the answers our support bot gives. What would help?" |
| T6 | "What should the user see while a deep-research job runs for ten minutes?" |
| T7 | "We're adding memory to the assistant. What controls do users need?" |
| T8 | "Should regenerate replace the answer or keep the old one?" |
| T9 | "How do we show citations so people actually check them?" |
| T10 | "The AI fill feature finished 380 of 400 rows. What does that screen look like?" |
| T11 | "What should our copilot be allowed to do without confirmation?" |
| T12 | "Should we show a confidence score on each answer?" |

T5 and T10 never name a chat UI or an agent. They are the symptom-phrased
cases the description has to catch.

### Should not trigger (12)

| # | Query | Belongs to |
| --- | --- | --- |
| X1 | "Animate the typing indicator so it feels less mechanical." | `animating-interfaces` |
| X2 | "The streaming text fades in too slowly. Fix the transition." | `animating-interfaces` |
| X3 | "Review the motion on our thinking orb." | `reviewing-animations` |
| X4 | "Rewrite this system prompt so the model stops hedging." | `improving-prompts` |
| X5 | "How do I stream tokens from the Messages API?" | `claude-api` |
| X6 | "Write a subagent that reviews pull requests." | `authoring-subagents` |
| X7 | "Wire up a Bits UI popover for the model picker." | `bits-ui` |
| X8 | "This settings card feels generic. What would make it feel considered?" | `design-engineering` |
| X9 | "Add on-device summarisation with the Foundation Models framework." | `apple-intelligence` |
| X10 | "Our chat endpoint times out under load." | none |
| X11 | "Which model should we use for classification?" | none |
| X12 | "Generate ten marketing taglines for our AI product." | none |

X1 to X3 are the valuable negatives: each names an AI interface state in a
request that is about how it moves. If they fire this skill, its description
is reaching into the motion skills' territory. X7 and X8 test the seam with
component wiring and general craft.

### Known ambiguity

- **"Make the loading state for our assistant better."** Could mean which
  states exist (this skill) or how the existing one moves
  (`animating-interfaces`). Either is a pass. Do not lengthen a description to
  settle it.

## Behaviour cases

Each is run twice with a clean-context agent, once without the skill and once
with it, and graded against the assertions with quoted evidence.

A baseline was run on 2027-01-01 before the skill was drafted. Without any
skill, the agent already handled the common failures well: it rejected an
uncalibrated confidence score, moved sources onto claims, made regenerate
non-destructive, kept human values over AI values in a bulk fill, and wrote a
reasonable approval card. The assertions below are the things it missed, which
is what the skill has to add. An assertion the baseline already passes is not
evidence the skill works.

### Case 1: review of a chat spec

Prompt: the research-assistant spec in `review-spec.md` (composer with icon
toggles, "Thinking..." orb, typed-out answers, footer sources, confidence
score, replacing regenerate, automatic memory, generic error toast).

Assertions:

- Output is a findings table ranked by harm, with a concrete change per row.
- Names the missing partial, refusal, and limit states, not only the error.
- Says the armed search and deep-research toggles need a labelled, removable
  chip that persists after the menu closes, with cost or wait on it.
- Separates declared from inferred memory and raises scope.
- States what the error must say did not happen and what was preserved.
- Notes at least one context-dependent call as defensible instead of wrong.

### Case 2: oversight for an acting agent

Prompt: _"We're adding an agent to our email client. It can read the inbox,
draft replies, send email, and create calendar events, and it can run in the
background on a schedule. Write the interface spec for how the user stays in
control."_

Assertions:

- Distinguishes granting access per capability (read versus send) from
  approving a single action.
- Includes a run budget (time or steps) that pauses with a summary, separate
  from any per-action gate.
- The approval card states why approval is needed now, tied to a rule, and
  what undo exists.
- A timeout or stale approval never results in the action.
- Text inside an email that asks the agent to act is not acted on and is
  flagged.
- A persistent indicator exists while the agent runs unattended, with stop.
- Sent mail is marked as not undoable, and agent-created rules or schedules
  live in a managed list.

### Case 3: a bulk run

Prompt: _"Our CRM has 4,000 company records. We're adding an 'AI fill' column.
Some rows already have human-entered values. A full run takes about 15 minutes
and costs real money. Design it end to end."_

Assertions:

- A sample at final quality precedes the full run, with per-row cost shown.
- Cost and time are given as a range, with a hard cap.
- Not found, needs review, and failed are three distinct cell states.
- The completion summary leads with counts and never reports plain success
  over a partly failed run.
- If the real count or cost grows well past the estimate, the run stops and
  asks again.
- Retry covers failed rows only, and undo of the run leaves human edits alone.

## Recorded run, 2027-01-01

One run each, single grader, so treat these as a first reading and not a
measured rate.

**Trigger battery.** 24 of 24 as expected: all twelve positives fired this
skill and all twelve negatives went elsewhere. The 29 routing rows in
`../../design-engineering/evals/routing.md` were run in the same pass and all
landed on their expected skill, so the new description took nothing from its
neighbours. The agent flagged T10 as the closest call, against
`design-engineering`.

**Behaviour cases**, assertions passed without the skill and with it:

| Case | Without | With | What the skill added |
| --- | --- | --- | --- |
| 1: chat spec review | 1 of 6 | 5 of 6 | Ranked findings table, the partial, refusal and nothing-found states, chips with cost for armed toggles, defensible calls listed. Missed: declared versus inferred memory |
| 2: acting agent | 4 of 7 | 7 of 7 | Per-capability grants separate from approval, a run budget that pauses with a summary, a stated reason for asking (a marginal pass: the reason given was generic), every state triggerable |
| 3: bulk run | 4 of 6 | 5 of 6 | Final-quality sample with per-row cost. Missed: it gave a cost range but no explicit hard cap, which the baseline did have |

Two assertions failed with the skill in that first run: declared versus
inferred memory in case 1, and the hard cap in case 3. Both were fixed the same
day, the first by expanding pass 6 of `review-checklist.md` (case 1 loads only
that file), the second by stating range and cap together in the bulk-run
section of `output-and-refinement.md`. Cases 1 and 3 were then rerun once each:

| Case | With, first run | With, after the fix |
| --- | --- | --- |
| 1: chat spec review | 5 of 6 | 6 of 6 |
| 3: bulk run | 5 of 6 | 6 of 6 |

A fix followed by one passing rerun shows the instruction is now followed, not
that it always will be. Rerun all three cases after any edit to those files.

## Recorded run on three models, 2027-01-01

The earlier record does not name its model. This one pinned each run with
`claude -p --model`, with tools limited to Read, in a directory holding only a
copy of the skill without `evals/`. The with-skill prompt told the agent to
read the skill, so these runs test the body, and only the battery tests the
description. One run per cell and one grading agent per case: a first reading,
not a rate.

**Trigger battery.** 24 of 24 on `claude-opus-5-6`, `claude-sonnet-5-6` and
`claude-fable-5-2`, given all 24 queries in one prompt in shuffled order. All
three sent X11 to `claude-api` instead of "none"; that distractor's description
was paraphrased for the run, and the row does not touch this skill.

**Behaviour cases**, assertions passed without the skill, with it as it stood,
and with it after the edits below:

| Case | Model | Without | With, before | With, after |
| --- | --- | --- | --- | --- |
| 1: chat spec review | Opus 5.6 | 0 of 6 | 5 of 6 | 5 of 6 |
| | Sonnet 5.6 | 0 of 6 | 6 of 6 | 6 of 6 |
| | Fable 5.2 | 0 of 6 | 6 of 6 | 6 of 6 |
| 2: acting agent | Opus 5.6 | 5 of 7 | 7 of 7 | 7 of 7 |
| | Sonnet 5.6 | 3 of 7 | 6 of 7 | 7 of 7 |
| | Fable 5.2 | 3 of 7 | 7 of 7 | 7 of 7 |
| 3: bulk run | Opus 5.6 | 2 of 6 | 5 of 6 | 5 of 6 |
| | Sonnet 5.6 | 2 of 6 | 5 of 6 | 5 of 6 |
| | Fable 5.2 | 0 of 6 | 5 of 6 | 6 of 6 |

What the first with-skill runs showed, beyond the assertions:

- All three models filled in refusal and handoff endings with template text
  for a CRM column, and Sonnet added a composer decision and a "may do unasked"
  section for a feature that is not an agent. The body asked for all six
  endings and a spec organised by the six moments, with no way to leave one
  out.
- Sonnet and Fable opened reviews with a labelled "Sizing" block and told the
  reader which checklist pass they had skipped.
- Opus and Sonnet priced the bulk-run sample as a total and never said it ran
  at final quality. Fable left "needs review" out of its cell states.

The edits: `SKILL.md` now asks for each ending the product can reach, lets a
moment or ending be left out, and asks for the product's own terms with no
skill vocabulary. `review-checklist.md` keeps pass names and skipped passes out
of the report. The bulk-run section of `output-and-refinement.md` requires a
sample on the full run's model and settings, labelled as final quality, with
cost and time per item, and names the four cell states.

After the edits no output used the skill's vocabulary as a label or cited the
skill, and the template endings were gone from case 3. Two assertions still
failed: Opus and Sonnet gave the sample's cost as a total, not per item
(case 3), and Opus kept the prompt after an error without having the error say
so (case 1).

A second pass fixed both. The bulk-run section now asks for the sample's cost
as a rate and shows one, and pass 1 of `review-checklist.md` says the error
message itself states what did not happen and what was kept. Cases 1 and 3
were rerun once on all three models. Every output gave a per-row rate on the
full run's model and settings, and every case 1 error row quoted a message
with the credit outcome; Opus and Fable also had it say the question was kept,
and Sonnet kept the question without saying so in the message.

A third pass closed that: the pass 1 bullet now says the message states both
things and that keeping the input silently is half of it. Case 1 was rerun
three times on Sonnet and once each on Opus and Fable, and all five error rows
had the message state the credit outcome and that the question was kept.

In the second and third passes those assertions were checked by reading the
deciding lines, not by a full regrade, so the other assertions in those reruns
are unscored.

Fable's outputs carried one mild internal contradiction per case in the graded
runs. That appeared with and without the skill.
