# Model and effort per phase

Which model and effort a phase of a change wants, the one pin already in a file, and what
can defeat it.

Contents:

- [The rule](#the-rule)
- [The one pin](#the-one-pin)
- [What is recommended](#what-is-recommended)
- [Tier changes the budget, not the pick](#tier-changes-the-budget-not-the-pick)
- [What can defeat the pin](#what-can-defeat-the-pin)
- [Answering a model question](#answering-a-model-question)

## The rule

1. **Planning gets depth.** Specs, root cause, refactor strategy, migration plan — durable
   multi-step judgement at the lowest token volume in the chain. A wrong plan is the most
   expensive error there is.
2. **Implementation gets speed.** Apply is a long loop of edits, commands, and test runs:
   latency- and output-dominated. The cheap tier wins, except where the implementation is
   genuinely hard (novel behaviour, a tricky migration).
3. **Interactive means `high`, not `xhigh`.** When the reasoning happens between short
   turns — a grill round, a shape interview, a seam sign-off — the top setting mostly buys
   latency the user sits through. Reserve `xhigh` for deep artifacts that run without a
   human in the loop.
4. **Escalate on evidence.** A shallow spec from a strong model, or repeated rework from a
   cheap implementation pass, justifies going up. Nothing else does — spraying the top
   setting across a chain multiplies cost without commensurate quality.

Effort values are `low`, `medium`, `high`, `xhigh`, `max`; available levels depend on the
model. Model values are `haiku`, `sonnet`, `opus`, `fable`, a full model id, or `inherit`.

## The one pin

One agent file this plugin installs carries `model:` and `effort:` lines. They execute
whether or not anyone reads this file.

| Agent | Runs at | Model | Effort |
|---|---|---|---|
| `flow-design` | `feature-flow` and `refactor-flow` · design | `opus` | `xhigh` |

- **Design is top tier at `xhigh`.** Design always exists; it shrinks to the Seams table
  for a one-module change. `flow-design` stays pinned because the hard cases still arrive
  there, and dispatching it lets the planning session stay on a cheaper tier.
- **Nothing else is pinned.** The design challenge (`doubt-driven-development`) spawns its
  own reviewer from the main session. Per-slice review is `mattpocock-skills:code-review`'s own two
  sub-agents on the session's model, which is why apply tells the user to review from a
  fresh session on a strong model. The closing `code-review-and-quality` pass, once per
  change, runs in the main session and wants the same strong model: it is the only review
  that hunts for defects.
- **Impeccable picks nothing for you.** Surface slices run on the session's model.

## What is recommended

A recommendation is a switch the user makes in their own session at an artifact
boundary. Only the `flow-design` row's design cell runs on its own.

| Flow | Planning | Implementation |
|---|---|---|
| `feature-flow` | Opus high — **xhigh at design, through the `flow-design` pin** | Sonnet medium; surface slices Opus high for a new visual world; review from a fresh session on Opus high |
| `bugfix-flow` | **Opus xhigh at diagnose** — root cause | Sonnet medium; Opus high review when the fix touched shared code |
| `refactor-flow` | Opus high — **xhigh at design, through the pin** | Sonnet medium; Haiku for mechanical migrate batches |
| `upgrade-flow` | Opus high; `research` runs in the background | Sonnet medium; Haiku for codemod batches |
| `setup-flow` | Opus high | Sonnet medium |
| `spike-flow` | Sonnet low–medium | Sonnet medium |
| `rapid-flow` | Sonnet low–medium | Sonnet medium |

**Three cells carry the premium spend on every tier:** feature and refactor design, and
bugfix root cause. The plugin pins the first two.

## Tier changes the budget, not the pick

The picks above hold on every plan; the plan decides how much of them fits in a week. When
the budget is tight, protect design and bugfix root cause, and drop marginal `refactor-flow`
and `upgrade-flow` planning to Sonnet first. Keep Fable for a single gate: depending on the
plan it can bill to usage credits, and the `/model` picker says when it does.

`opusplan` — Opus in plan mode, Sonnet in execution, switched at the boundary — is rules 1
and 2 expressed as one alias, and the first burn control to reach for when the budget is
tight. Default effort is `medium` on the current model families, so the deliberate moves are
up: to `high` for planning, and to `xhigh` at a gate. Hitting a usage limit never triggers a
model switch: rate-limit, billing, auth, request-size and transport errors are all excluded
from the fallback machinery.

## What can defeat the pin

- **`CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1`** makes Claude Code ignore frontmatter `model:` and
  run subagents on `CLAUDE_CODE_SUBAGENT_MODEL`, or on the main conversation's model when that
  is unset. Without the force flag, `CLAUDE_CODE_SUBAGENT_MODEL` only supplies a model to
  agents that name none, and the pin wins.
- **The organisation's model allowlist.** When `availableModels` blocks `opus`, the agent runs
  on the first of these that applies: the newest permitted Opus, on providers that support the
  substitution; `CLAUDE_CODE_SUBAGENT_MODEL`, if set; the main conversation's model. An
  interactive session warns and names the replacement, but the schema still reads as though
  the pinned model had drafted the design.

Resolution order, highest first: the per-invocation model → frontmatter `model:` →
`CLAUDE_CODE_SUBAGENT_MODEL` → the main conversation's model. Subagents inherit the main
conversation's extended-thinking configuration; there is no per-subagent thinking setting.

`/status` reports the live model and effort, which is the cheapest available check that a
switch actually took.

## Answering a model question

Name the phase first, then the model and effort, then whether it is a pin or a
recommendation. Conflating those two is the error worth avoiding: a pin runs on its own,
while a recommendation needs the user to set it at an artifact boundary. Mention their
subscription tier only if it changes the answer.

**How a recommendation is actually applied**, when they ask or when the answer is "switch":

1. `/clear` — **first**, not after. A model or effort switch made inside a full window
   still drags that window into every following turn, so switching without clearing buys
   much less than it looks like.
2. `/model` — model with up/down, that model's effort with left/right, one dialog.
   `/effort` alone covers the common case where only the depth is wrong.
3. The `openspec-*` skill, **with the change name** — `/openspec-apply-change <change>` or
   `/openspec-continue-change <change>`. Both infer the change from the conversation when the name is
   omitted, and clearing is precisely what removes what they infer from.

The biggest single switch in any chain is the gap between the last planning artifact and
the first line of code — rules 1 and 2 above are that gap. A flow follows `tasks.md`'s
Session line there: single-session apply continues in the planning window, so skip step 1,
and multi-session runs each slice in a fresh session. Between *planning* artifacts, skip
step 1: the flows want their planning run in one unbroken window. An effort change there
normally keeps the prompt cache on current models; a model change re-reads the whole window
uncached, so switch models only when the next artifact needs it. Clearing never loses chain
state, because artifact status is pure filesystem existence. Confirm the result on the
status line rather than assuming it.

One piece of general tier advice does **not** apply in a repository this plugin configured:
setting `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1` for cheap fan-out would collapse the design
pin. `CLAUDE_CODE_SUBAGENT_MODEL` on its own does not. Say so if the user raises it.

Sources: `payload/agents/flow-design.md`, and the Claude Code docs under
<https://code.claude.com/docs/en/>: `sub-agents` for the resolution order and the allowlist,
`model-config` for aliases and default effort, `prompt-caching` for what a switch costs.
Model versions, usage limits, and prices change: point the user at `/usage` and those pages
rather than quoting figures.
