# Agent Oversight

For anything that acts: sends, spends, deletes, publishes, deploys, changes
records, or contacts people. Chat patterns govern turns. These govern side
effects and lasting control.

People delegate to agents they can see, stop, and take back from, not to the
most autonomous ones.

Contents:
- [Five separate controls](#five-separate-controls)
- [Granting access](#granting-access)
- [Autonomy levels](#autonomy-levels)
- [What to gate](#what-to-gate)
- [When the gate happens](#when-the-gate-happens)
- [The approval card](#the-approval-card)
- [Plans and previews](#plans-and-previews)
- [Budgets, thresholds, ceilings](#budgets-thresholds-ceilings)
- [During the run](#during-the-run)
- [After the run](#after-the-run)
- [Undo, checkpoints, delay](#undo-checkpoints-delay)
- [Untrusted content](#untrusted-content)
- [Money](#money)
- [Several agents](#several-agents)
- [Shared surfaces](#shared-surfaces)

## Five separate controls

Designs go wrong by folding these into one switch. They answer different
questions and most agent products need several.

| Control | Question it answers | Bounds |
|---|---|---|
| Consent | What data may it see? | Data |
| Delegation | What may it do on my behalf? | Tools and actions |
| Approval gate | May it do this one thing now? | A single action |
| Autonomy budget | How long may it run unattended? | Time and steps |
| Ceiling | What is the most it may spend? | Money and usage |

Consent governs data. Delegation governs agency. Revoking is the inverse of
delegating and must be as easy to find. A budget permits a burst of progress;
a gate stops one high-impact action inside it. Budget the run, approve the
reach.

## Granting access

- Permission is per capability, grouped read versus write versus delete, each
  with a plain description. Reading an inbox and sending mail are separate
  grants.
- No "allow all" as the default. Many toggles with no guidance produce a
  blanket yes, so mark the recommended settings.
- Ask in the flow at the moment the capability is needed, and remember the
  answer. All-or-nothing authorisation buried in settings is the anti-pattern.
- Show permissions before install or connect, never after.
- A change applies immediately, without reconnecting everything.
- Grants carry a default expiry where possible, stay listed and auditable, and
  can be revoked in one action that also stops scheduled work.
- Flag drift: when permissions have accumulated, or a model or connector
  update changed what a grant means.
- Do not show a toggle the platform cannot enforce.
- Grant risky write access last, after the user has seen undo and approval
  work. Never gate the accountability controls themselves (export, delete,
  revoke, review).

## Autonomy levels

State the level in plain words and keep it visible with one sentence on what
it will do: suggest only, ask first, run through.

- New users, and irreversible or external actions, default to ask first.
- Offer run-through only for narrow, reversible toolsets or after the scope is
  understood.
- Where tools differ in risk, set the level per tool: always, ask, or deny.
  Show the resulting policy as an editable summary.
- Autonomy can be earned, for example after several approved drafts, but the
  unlock is offered, not silent.
- A change of level, an error, or a riskier step pauses and re-states what is
  about to happen.
- The same rules hold across every surface the agent has: app, command line,
  background.
- A background run never raises its own permission level.
- Never ship one autopilot switch that quietly covers irreversible actions.
- When the agent has opted out of asking, keep that condition conspicuous with
  a way back.

## What to gate

Gate on: money, sent or published communication, contacting someone new,
deletion, production changes, data leaving the organisation, legal or
compliance effect, and anything bulk.

Do not gate: search, drafting, local reversible edits, repeats already covered
by an approval, and batch work already covered by budgets, rollback, and
failure alerts.

- Tag each proposed action by how undoable it is: easy to undo, hard to undo,
  cannot be undone. Visual weight and confirmation strength follow the tag. A
  draft edit and a payment must not share a primary button.
- Reach and reversibility combine. Large reach plus irreversible always raises
  friction.
- Do not call something reversible when the undo window is tiny or unreliable.
- Over-gating is a failure, not caution. It trains blind approval and makes
  the product feel broken. Watch how often users edit before approving; that
  is the sign the gate is doing work.
- Gate the publish, send, or spend. Do not gate each micro-edit on the way
  there.

## When the gate happens

| Situation | Gate |
|---|---|
| Standing access to sensitive tools | Before the run: per-tool grant, then no per-message prompt |
| A one-off consequential action | After the draft: a preview card at the moment of action |
| Long run producing consequential output | Both |
| Ambiguous request | Clarify first, with the fewest questions that unlock a good draft |

Gather likely permissions up front when the user expects autonomy; repeated
halting is resented. Approval always comes before the side effect. Approval
after the fact with a buried undo is not a gate.

## The approval card

A card that hides the exact payload is theatre. It needs:

1. **The action** as verb plus specific object: "Send reply to Dana Ruiz".
2. **The exact payload**, not a summary: recipients, full text, attachments,
   amount, diff, target. In the destination's own format where possible.
3. **Scope**: how many, which, and a way to inspect the items.
4. **Impact** in plain language, not colour alone, with risk flags such as
   first-time recipient, external, bulk.
5. **Why approval is needed now**, tied to a rule: "audience over 25", "above
   your $500 limit". An unexplained pause reads as breakage.
6. **Edit and decline as first-class actions** beside approve, at equal
   weight. Consent applies to the edited payload.
7. **What happens next and how to undo it**: "can be unsent for 10 minutes",
   "cannot be undone".

Also:

- Approve is not the default focus and is not triggered by Enter.
- A timeout declines. It never approves.
- An approval is never reused for a different target or amount.
- If the situation changed since the draft (new replies in the thread, price
  moved), say so and require a fresh look.
- Offer "always allow" only scoped to a class of action, never globally, and
  never for the highest-risk class. Re-prompt when the class gets riskier.
- Batch approval only when every item is low-risk and unflagged.
- Notify through a channel the user will see, so a run does not stall
  waiting.
- Confirm the cost as well as the action.

## Plans and previews

- Showing planned steps turns a black box into a proposal that can be
  rejected. A plan is either advisory (shown, never blocking) or contractual
  (must be approved). Block only when the run is costly or high-risk.
- A pre-run preview offers proceed, edit plan, or cancel, and lists side
  effects: tools, targets, reach, cost.
- A plan is skimmable in seconds, editable per step, and skippable by
  experienced users.
- Execution matches the plan, or the plan updates and says why. Silent
  divergence destroys trust. Reuse the plan as the progress tracker.
- A dry run shows targets, actions, reversibility, and cost, with a readable
  receipt (who, what, how much) in place of raw payloads. If the dry run
  cannot faithfully mirror real permissions and behaviour, do not offer it: a
  false preview is worse than none.
- An explicit plan-versus-act mode is a useful pre-send contract. Consider
  which is the default.

## Budgets, thresholds, ceilings

- **Budget** (time, steps, iterations): stated before and during the run, with
  a used-against-cap meter. At the cap the run pauses with a summary of what
  happened, and extends only by an explicit action.
- **Threshold** (risk content of one action): a line such as an amount, a
  recipient count, an unknown recipient, or a data class, above which the
  agent drops to ask-first. Visible and adjustable. When one fires, name it.
  Set too low, everything escalates and the autonomy is fake.
- **Ceiling** (money, usage): actually halts. A warning or an email is not a
  ceiling. At the cap, keep completed work, explain, and offer raise, wait, or
  reduce scope.
- **Estimate**: before a costly run, a range with its main drivers and the
  choice to proceed, reduce scope, or cancel. If an honest range is not
  possible, say so.

The estimate informs consent. The meter tracks the run. The ceiling enforces
the stop. Loops state their maximum iterations and stop condition.

## During the run

- A persistent indicator in global chrome whenever the agent runs unattended,
  with pause, stop, live log, and current permissions. See `run-states.md`.
- Name the phase and what is being touched. Keep elapsed time visible.
- Step states: queued, running, waiting for approval, error, retried, done.
- Mark steps the user wrote versus steps the agent generated.
- Flag every handoff to an external system: what data leaves, to where, under
  whose authority.
- Self-correction happens in the open: the failed step, the suspected cause,
  the next attempt, with a capped count. Never claim success while checks
  still fail. Where a retry could amplify damage, stop and notify.
- An emergency stop is always available for anything that acts.
- Admitting there was nothing to work with beats fabricating a result.

## After the run

- A plain receipt: who or what acted, when, on what, with links to each
  object and undo where it exists.
- Counts by outcome: done, awaiting approval, skipped, failed.
- Distinct completion states: approved, in progress, completed, pending.
  Never imply an action finished when it was only queued.
- Mark what cannot be undone as such.
- Flag anything the agent was unsure about or declined to do.
- Things the agent created that persist (rules, schedules, orders) live in a
  managed list, not only in a transcript.
- Keep a searchable activity history with retention limits.

## Undo, checkpoints, delay

- A restore point sits on the turn it belongs to, not in a version menu.
  Create one before bulk edits, migrations, and permission changes.
- Restoring says what later work will be lost, and partial restore that leaves
  systems inconsistent is a failure.
- No checkpoint can undo an external effect. A sent email stays sent. Say so,
  and gate those actions instead.
- A short cancellable delay after approval (5 to 30 seconds for a message,
  longer for deletes and spends) catches slips. It shows what will happen and
  when, with cancel that works. It is never the only safeguard for something
  irreversible.
- Rollback is one gesture from where the work is.

## Untrusted content

Interface design cannot solve prompt injection, but it decides how much damage
one causes.

- Text inside an email, document, or web page is content, never a command. If
  it asks the agent to act, the agent does not, and the run report flags it.
- Keep trusted and untrusted content visibly distinct.
- Never run a tool automatically on an instruction found in retrieved content.
  Show a readable preview and require confirmation.
- Show which sources are in use on each message, with a way to pause one, a
  per-connector tool-off, and a read-only mode.
- On suspected injection, return a safe summary instead of acting.
- Record which sources influenced an action.
- An "agent is active" indicator is not security, and the product should not
  be described as secure while contexts mix.
- Mask secrets and personal data on the way in and show that masking ran,
  without claiming full coverage.

## Money

Spending is the strictest case, with two tiers.

- **One charge**: a short-lived approval object showing the seller of record
  and the name that will appear on the statement, line items, an all-in total
  with tax and fees, the payment method masked, and a one-line reason tied to
  the request. It expires in minutes, and an expired one is dead.
- **Repeated purchases**: a standing mandate set in advance with a per-charge
  cap, a running budget, a merchant allowlist or category, an expiry, a stated
  behaviour when a charge falls outside it, and revoke beside the active
  limit. A cap with no merchant restriction is too wide. Never raise a cap
  silently. Do not re-ask inside a limit the user already set.
- The first "buy" tap prepares a checkout. It never charges. A separate review
  step states the amount on the pay button, with cancel at equal weight.
- For payment, move approval out of the conversation into a native sheet with
  device authentication, so a chat message cannot imitate it.
- The agent never holds the real card. Use a credential scoped to one seller,
  amount, and expiry, and say so.
- Always name who is selling and who handles returns. Never present the
  assistant as the seller.
- The purchase record shows each charge with status, seller, amount, and a
  cancel or return action with its deadline. Suggestions are not listed as
  purchases.
- On decline, say why, keep the cart, and do not retry on another method
  silently.

## Several agents

- Show who owns each step, what passes between agents, and where a person
  approves. A step list or swimlane is usually enough; use a graph only when
  branching or parallel work would make a list misleading.
- Sub-agents appear as nested items in one timeline with per-child stop,
  scope, and cost, and a single approval surface. Show a summarised handoff,
  not raw chatter.
- Parallel agents need conflict warnings and a cost view.
- A person gates any boundary between agents that can spend, message, or
  delete.
- Do not build orchestration views for a single-agent chat.

## Shared surfaces

When an agent works in the user's browser, app, or a shared document:

- Mark what is in the agent's view, and let the user limit it to a tab, app,
  or frame.
- Offer take-over at any moment.
- Put what the agent saw, not only what it did, into the activity record.
- Hard stops at payment and sensitive data hand control back to the user.
