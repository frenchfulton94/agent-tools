# Run States

What the user sees from send until the run ends, and the six ways it can end.
A state counts as designed only when someone can trigger it on demand in a
test build. Every run ends in a result, a retry, or an explanation.

Contents:
- [Waiting and working](#waiting-and-working)
- [Streaming](#streaming)
- [Stop, pause, and steer](#stop-pause-and-steer)
- [Long and background runs](#long-and-background-runs)
- [Time and cost while running](#time-and-cost-while-running)
- [Partial result](#partial-result)
- [Error](#error)
- [Refusal](#refusal)
- [Limit reached](#limit-reached)
- [Handoff to a person](#handoff-to-a-person)
- [Accessibility of live output](#accessibility-of-live-output)

## Waiting and working

- Acknowledge the send instantly and block a duplicate submit.
- Within one to two seconds, replace the generic indicator with named work in
  plain language: "Searching the web", "Reading 6 sources". "Thinking" and
  "Processing" say nothing.
- Past roughly ten seconds, show elapsed time and offer to notify on
  completion.
- An indeterminate spinner is acceptable for a few seconds and never for a
  multi-minute job.
- Show only work that is happening. No invented steps, no progress bar that is
  not measured.
- Steps belong to the response they produced: collapsed to one line once the
  answer arrives, expandable, and still there later. Each step has a specific
  label and a duration.
- Raw reasoning tokens and tool payloads are not the default view.
- Capture the waiting state at 1, 10, and 60 seconds under slow conditions.
  Designs judged at typical latency fail at the tail.

Choose the placeholder by the shape of what is coming. Stream prose. Use a
skeleton matched to the final layout for cards, tables, and panels. Skip a
skeleton under about 200ms, and when the output shape is unknown, because a
wrong skeleton misleads. On failure a skeleton becomes an error, never grey
bars left behind.

## Streaming

Streaming's value is that the user can read early and interrupt, not the
typing effect. Never hold a finished answer back to animate it.

- Send becomes Stop for the duration.
- Text streams into a stable block. Reserve space for tables, code, and
  citations that arrive late so the layout does not jump.
- Render a code block or structured object when it is complete, and do not
  enable actions on half-formed output.
- Follow the newest output only while the user is at the bottom. Once they
  scroll up, stop following and show a "jump to latest" control that says new
  content arrived.
- Copy, retry, and feedback controls appear when the answer has settled.
- Keep the in-progress answer visibly distinct from a final one, and
  distinguish stalled from still working.
- On completion, remove the caret, Stop, and Continue so the result reads as
  finished.

## Stop, pause, and steer

Name the controls by what they keep.

| Control | Effect |
|---|---|
| Stop | Ends the run. Partial output stays on screen, marked incomplete, and remains copyable and in context |
| Pause | Halts without losing progress. For long agentic runs |
| Finish now | Ends research early and answers from what has been gathered |
| Continue | Picks up from the cut point. Do not offer it if the system cannot really continue |

- Stop is one action, in the same place every time, reachable until the run
  completes, with a keyboard equivalent.
- Stop halts new side effects immediately and leaves a stated leftover
  condition. On resume, list side effects already applied so they are not run
  twice.
- If an operation is unsafe to interrupt mid-write, make it transactional or
  disable interrupt and say so.
- The composer stays open during a run so the user can redirect, queue a
  follow-on task, or add context without cancelling.
- Interrupt stops work in progress. Undo reverses completed work. Agents
  usually need both.

## Long and background runs

- Before starting, give the expected duration and say whether the user can
  leave.
- Let multi-minute work run in the background with a completion notification.
  Use a channel outside the app when the run would otherwise stall waiting
  for a person.
- Show a persistent, glanceable indicator in global chrome while anything runs
  unattended, with pause, stop, and a link to the live log. It clears when the
  run ends. A stale "running" badge is a failure.
- Percent alone is thin for long jobs. Add the current stage or an estimate.
- A long job does not block the next send.
- Several parallel jobs need a queue view: pending, running, done, failed.
- Scheduled jobs show cadence, timezone, next run, last status, and
  pause/delete, with each run linked to its output. Missed runs and quiet
  infinite retries are the failures to prevent.
- Close with a completion summary that ties the output back to the original
  request.

## Time and cost while running

- Give time estimates as ranges and revise them at phase changes. A precise
  countdown that stalls at 99% is worse than "about a minute".
- If the task is too unpredictable to estimate honestly, say "varies" and show
  progress instead.
- A long estimate always comes with cancel.
- For metered runs, show a live meter with stop beside it, early enough to
  act on. When tool calls multiply spend, show that.
- When the run ends, the meter becomes a receipt. If actuals diverged from the
  estimate, say what drove it.
- Say what stopping costs before the user stops.

## Partial result

Some of the work succeeded. This is the most common ending for anything that
fans out, and a success banner over a half-done job is worse than an error.

- Lead with counts: "42 of 48 done".
- List each failure with its reason.
- Offer retry for the failed items only, without repeating side effects that
  already happened.
- If the world is now in an inconsistent condition, name it.
- Leave a resume point.
- Distinguish the per-item outcomes: done, needs review, not found, failed.
  "Not found" is an honest answer and must look different from an error and
  from a guess.

## Error

- Say what happened and whether retrying will help. Distinguish transient from
  permanent.
- Style the failure differently from an answer. Confident prose over a miss is
  the worst outcome.
- State what did not happen: nothing written, nothing sent, no charge.
- Confirm what was preserved. Never clear the user's input or earlier turns.
- One primary recovery: retry, fix the input, or restore a checkpoint.
- Attribute a tool failure to the tool, not to a vague model error.
- Automatic retries are shown ("attempt 2 of 3"), capped, and never silent
  when they spend. Do not auto-retry an action with side effects, such as a
  payment.
- A fallback is named as a deliberate switch, not a hidden downgrade.
- When retries are exhausted, stop with a handoff or an explicit dead end.
- Put the error in the thread where the work was, not in a toast that
  disappears.

## Refusal

Three kinds need three different next steps.

| Kind | Meaning | Next step |
|---|---|---|
| Won't | Policy | Nearest acceptable alternative |
| Can't | Capability | What it can do instead, or where to go |
| Not allowed | Permission | How to get access, or who grants it |

- Refuse once, briefly, without moralising.
- Still do the parts of the request that are acceptable.
- Never quietly water an answer down. If something was left out, say so.
- Provide a way to report a wrong refusal.
- When the system cannot perform an action at all, say so in the first line,
  ask only what is needed, and hand off to a surface that can. Never imply the
  action completed.

## Limit reached

- Warn before the wall. A hard stop mid-task without warning is a product
  failure.
- At the limit, say which limit, when it resets in local time, and what still
  works.
- Preserve the work in progress and keep earlier results readable.
- Offer real choices: wait, reduce scope, switch to a lighter option, raise
  the limit. Not only upgrade.
- When several caps exist, say which one fired.

## Handoff to a person

- Trigger on low confidence, a policy block, repeated failure, an explicit
  request, or high stakes. A visible human path within two failed attempts is
  a reasonable bar.
- Honour a request for a person the first time it is made.
- Say who will respond and when, including outside working hours.
- Carry the transcript and what was already tried, so nobody repeats
  themselves.
- Make the switch visible in the thread. A silent swap feels like deception.
- Show queued, assigned, and replied as distinct states.
- Do not offer a handoff with nobody behind it.

## Accessibility of live output

- Do not announce each token. Use a polite live region for start and
  completion, or a single "response ready" cue.
- Announce state changes: started, stopped, failed, waiting for you.
- Every state signal carries text or an icon as well as colour or motion.
- Honour reduced motion with a static equivalent for each state.
- Keep focus where the user put it. Streaming output must not steal it.
