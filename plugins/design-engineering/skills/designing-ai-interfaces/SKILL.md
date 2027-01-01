---
name: designing-ai-interfaces
description: 'Designs and reviews the interface of an AI product or feature: the prompt composer, streaming and run states, citations and confidence, memory and privacy controls, and the approval and oversight of agents that act. Use when building or critiquing a chat UI, copilot, assistant panel, or agent surface; when deciding how to show a model working, failing, refusing, or calling a tool; when an AI feature feels untrustworthy, opaque, or out of the user''s control; or when deciding what an agent may do without asking. For the motion of a streaming or loading state use animating-interfaces; for general component craft use design-engineering.'
license: MIT
---

# Designing AI Interfaces

An AI feature's output is probabilistic, often slow, sometimes wrong, and
increasingly able to act. So the thing being designed is not the screen where
it works. It is the set of states the feature can be in and the control the
person keeps in each one. A spec that shows only the successful answer is
unfinished, however good that screen looks.

This skill decides which states exist, what each must say, and what the user
can do there. It is stack-neutral. How a state moves belongs to
`animating-interfaces`; component wiring belongs to the `frontend` plugin.

## Size the problem first

Three answers set how much of this skill applies. Get them before designing.

- **What can it touch?** Reads only; writes the user's own reversible content;
  or acts on the outside world (sends, spends, deletes, publishes, contacts
  people). Each step up adds obligations, and the last adds all of
  `references/agent-oversight.md`.
- **Is AI the product or a feature inside one?** A product gets a composer and a
  thread. A feature should appear where there is already something to act on,
  keep the host product's verbs, and write its results into the host's own
  objects instead of stacking an AI card beside them.
- **How long and how costly is one run?** Seconds and free needs little. Minutes
  or metered needs estimates, progress, backgrounding, and a stop that says
  what it keeps.

## Walk every surface through six moments

Most gaps come from skipping a moment, not from getting one wrong. For each,
write what the user sees and what they can do.

1. **Before send.** Can they tell what will be sent and what it will do:
   attached context, active tools or mode, model, cost or wait if either is
   material? Is the empty state a runnable first job?
   `references/composer-and-input.md`
2. **While it runs.** Acknowledged instantly, named work within a couple of
   seconds, a stop that is always reachable and keeps partial output.
   `references/run-states.md`
3. **How it ends.** Six endings, not two: result, partial result, error,
   refusal, limit reached, handoff to a person. Design each one this product
   can reach.
   Partial is the most common and the least often designed.
   `references/run-states.md`
4. **The result.** Where claims come from, how sure the system is, and how to
   improve the output without losing what was there.
   `references/trust-and-provenance.md`, `references/output-and-refinement.md`
5. **If it acts.** What it may do unasked, what it must ask, what the ask
   shows, and what record and undo exist afterwards.
   `references/agent-oversight.md`
6. **What persists.** What is remembered, stored, trained on, or shared after
   the session, and where the user sees and changes that.
   `references/memory-and-privacy.md`

Read the reference for a moment when the task centres on it. For a review of
an existing spec or screen, read `references/review-checklist.md` and use its
output format.

## Rules that hold on every surface

- **Nothing AI-made overwrites.** Output lands as a suggestion, a sibling
  version, or a branch, with accept, reject, and a way back. Human-entered
  values outrank AI values until a person says otherwise.
- **No silent change of capability.** Model swaps, mode changes, dropped
  attachments, truncated context, fallbacks, and retries that spend are all
  announced where the user is looking.
- **Armed state stays visible after the menu closes.** Anything that changes
  cost, latency, data access, or behaviour shows as a labelled, removable chip
  before send. A tinted icon is not a state.
- **Say what did not happen.** A failure names its cause, states what was not
  done ("nothing was sent"), says what was kept, and offers one next step.
- **Friction follows harm.** Scale confirmation to irreversibility, reach, and
  cost. Uniform confirmation trains blind approval, which is worse than none.
- **Evidence sits on the claim.** A source list at the bottom reads as
  unsourced. A missing source is stated, never filled in.
- **A disclaimer is not a safeguard.** Assume "AI can make mistakes" is
  unread. Put a specific caution at the point of decision, or rely on sources
  and review.
- **No fake signals.** No progress that is not measured, no "searching" when
  no tool ran, no confidence number without calibration, no control the
  backend cannot honour.
- **Collapse detail, never consent.** Traces and source lists can start
  closed. Permissions, spend, deletion, errors, and the provenance needed to
  trust a claim cannot sit behind "show more".
- **Every state is reachable on demand.** If nobody can trigger the partial,
  refusal, or limit state in a test build, it has not been designed.

## Calls that depend on the product

These are genuine disagreements between good products. Make the call from the
condition, and say which condition you used.

| Decision | Lean one way when | Lean the other when |
|---|---|---|
| Calm composer vs controls up front | Plain chat, mobile, first-message rate matters most: keep send, attach, one tools entry | A wrong mode or model costs real time or money: show model, effort, and mode before send |
| Web search on by default vs armed by the user | Answers are usually better grounded and users expect it: default on, disclose in the answer | Users may expect a private or offline answer, or search changes cost: make it a visible choice |
| Outcome labels vs model names | Mainstream users: "Fast", "Thorough", with the model name as subtext | Developers and teams who compare models: real names with a one-line tradeoff |
| One autonomy setting vs per-tool policy | Few tools of similar risk: suggest, ask first, run through | Tools differ in risk: always/ask/deny per tool, plus thresholds and budgets |
| Reasoning shown vs collapsed | Long, costly, or agentic runs: steps visible while running, then collapsed | Short answers: none. Regulated domains: be wary of presenting a narrative as the true cause |
| Confidence bands vs numbers | Almost always: plain bands on the specific claim, with a reason and a next step | Only with validated calibration, and never in place of sources |
| Automatic memory vs explicit save | Continuity is the product and a visible list ships with it | Shared devices, regulated data, one-off tasks: off or ask per save, narrowest scope first |
| Approve before the run vs after the draft | Standing access to sensitive tools: grant per tool up front | One-off consequential actions: preview card at the moment of action. Long runs need both |
| Inline result vs separate artifact pane | Short answers, mobile, low keep rate | The user iterates on one object across turns or needs to export it |

## Output

When designing, deliver a spec organised by the six moments, with each state
named, its trigger, what it shows, and the actions available. Note which
context-dependent calls you made and on what condition. Cover a moment or an
ending only where the product has one, and leave the rest out.

The reader has not seen this skill. Write in the product's own terms, with
headings that name the product's screens and states, and without citing the
skill or its vocabulary ("sizing", "moments", "passes").

When reviewing, deliver the findings table from
`references/review-checklist.md`, most harmful first, and say plainly if the
design is already sound.

Numbers in the references (counts of starters, seconds before showing elapsed
time, undo windows) are starting points drawn from shipped products, not
research findings. Keep them when nothing better is known; replace them when
the product's own data says otherwise.
