# Composer and Input

Everything a person can type, attach, switch, and spend before the model runs.
The composer's job is to make intent legible before send.

Contents:
- [The empty state](#the-empty-state)
- [Where the input lives](#where-the-input-lives)
- [Context the model will receive](#context-the-model-will-receive)
- [Modes and tools](#modes-and-tools)
- [Model and effort](#model-and-effort)
- [Prompt help](#prompt-help)
- [Voice](#voice)
- [Commands and mentions](#commands-and-mentions)
- [Limits and cost at the composer](#limits-and-cost-at-the-composer)

## The empty state

A bare box is approachable and still exposes the hardest step: most people
cannot say what they want in a few words, and vague input gets vague output.
Treat that as an onboarding failure, not a model one.

- One line saying what this is for, in the user's terms. Not a greeting, not
  "ask me anything".
- Three to five starters, each a runnable job drawn from the person's own
  context (their role, open document, recent work). Never a starter the
  product does badly or that this plan cannot run.
- Tapping a starter fills the composer for editing. It does not send, unless
  the job is trivially safe. If it would touch data, publish, or spend, it
  previews first.
- Starters leave after the first send. Follow-up suggestions replace them.
- Setup questions are allowed before first use only if the answers change the
  first output. Every other question waits. Always offer skip.
- Test: a new account completes one useful job in under two minutes.

When AI is a feature inside another product, skip the empty state entirely.
Offer the action at the point of work, once there is content to act on:
"summarise" on a blank page is noise.

## Where the input lives

Pick the form from the job, not from habit.

| Form | Use when |
|---|---|
| Persistent chat box | Back-and-forth, open questions |
| Inline composer on a selection | Precise edits to part of existing content |
| Side panel | Long tasks drawing on several sources beside the work |
| Command palette or slash menu | Expert users, many discrete actions |
| Structured form or template | The task is known, inputs are predictable, and it repeats |

State the default scope of a prompt (selection, document, workspace) in the
composer, and make changing it one step. Accidental whole-document edits come
from an unstated scope.

Chat is the wrong container for structured work. If the output is rows,
fields, or a multi-stage process, give it a table, a form, or a workflow view
with save and resume.

## Context the model will receive

The chip row is an audit of what will be sent.

- Every attachment, mention, connector, and selection is a named, typed,
  individually removable chip. Real filename, not "1 attachment".
- Show parse status per file (reading, ready, failed) and, for documents, a
  hint of what was read: page count, a thumbnail, extracted fields.
- Block or warn on send while any item is still uploading or has failed, with
  the error on the item itself.
- State limits before the user hits them: size, count, supported types.
- Removing an item never clears the typed text.
- Warn when context is truncated or an attachment is dropped. Silent context
  handling is the most common complaint in this area.
- Let the user say whether an attachment is the subject or a style reference.
  They steer differently.
- Accept attachments on any turn, not only the first.
- For large corpora, use project-level context instead of dozens of chips.
- Retrieved context the user cannot see or remove is a risk. At minimum show
  which sources were used on the answer.

## Modes and tools

A mode is a contract: the same input now does something different. It earns a
place only when the output contract changes.

- Deliberate entry, visible state while active, obvious exit.
- After the menu closes, the armed mode or tool is a labelled chip in the bar
  with a remove control. This is the single most common gap in shipped
  composers.
- The placeholder and starters change to match the armed mode.
- Label by outcome ("Search the web", "Create image"), not internal tool name.
- A slow or metered mode must not look as cheap as a fast one. Put the wait or
  cost on the option and on the chip.
- On switching, say what carries over (attachments, memory) and what resets.
- The in-thread status must match what the chip promised.
- Whether modes are mutually exclusive is a product decision. If two can be
  combined, show two chips. Do not imply exclusivity the system does not have.
- Mode chips belong in the bar when choosing a mode is the product. Otherwise
  put them behind one entry point so most people just type.
- One capability, one door. If a starter, a menu, and a slash command all
  reach the same thing, they share names and land in the same state.
- Keep attach visible on the bar when attaching is a common first move.
  Hiding it in a menu keeps the bar calm and fights a strong habit.
- A message saying a feature needs another mode offers the switch in place.
  A notice with no action is a dead end.
- Keep tool choice and model choice as separate controls.

## Model and effort

- Show the active model where generation happens. Hiding it confuses people
  when speed or quality varies.
- Describe each option by its tradeoff: speed, depth, cost. Several bare names
  on one screen need a map. See the labels call in SKILL.md.
- Watch label collisions. "Low" beside a model name reads as low quality; a
  tier name reused as a mode name misleads.
- Keep effort or thinking level apart from the model picker, each with a line
  on what it buys.
- Locked options appear in the picker with how to unlock them. A picker that
  is mostly locks is an advert, and a detached upsell row inside a capability
  list erodes trust.
- Automatic routing is a fine default with a manual override. Routing must not
  silently downgrade after send.
- Label each past answer with the model that produced it. A mid-thread switch
  applies from the next message and leaves a marker.

## Prompt help

- **Follow-up suggestions**: two to four, derived from the answer just given,
  replaced after each reply, editable before send, and absent during an agent
  run. Generic "tell me more" is clutter. Skip them in dense professional
  tools and when the answer is already a list of next steps.
- **Clarifying questions**: ask before an expensive run, and only what the run
  depends on. Otherwise answer first, then ask. These should fade as context
  and memory accumulate.
- **Prompt rewriting**: if the system rewrites the prompt, show the rewrite and
  let the user edit it before anything costly runs. Keep their nouns and
  constraints; add no facts or scope.
- **Templates**: fixed structure with variable fields for repeated tasks. Mark
  required fields. Do not put a template in front of a simple first use.
- **Galleries**: every example is one action from "start from this", and shows
  the prompt and settings that made it.

## Voice

- Dictation (speech into the text field) and live voice conversation are
  different features. Give them different, labelled controls. Identical icons
  for both is a repeated failure.
- A live microphone always has a visible indicator and an easy stop.
- Show the transcript as it forms, styled differently while still provisional.
- Let the user edit before anything consequential is sent. Do not auto-send,
  least of all on low recognition confidence.
- Show the processing state quickly after speech ends, around 200ms, so
  people do not talk over the model.
- Listening, processing, speaking, and idle must each look different and carry
  a text or icon label. Under reduced motion, use static equivalents.
- Voice commands that pay, send, or delete need read-back and explicit
  confirmation scaled to the stakes, with an on-screen echo for purchases.
- Always keep typing available.

## Commands and mentions

- `/` for actions, `@` for context. One trigger each, styled differently.
- Both are accelerators. Every feature they reach also has a visible control.
- Show a hint that they exist, and a description per command.
- A palette and a slash menu share one action model, not two overlapping
  lists.
- Ghost-text completion commits only on an explicit key, never on a pause,
  never submits, and is suppressed in secret fields.

## Limits and cost at the composer

- A disabled send button always says why.
- Show remaining allowance before the wall, with the reset time in local time
  and what still works. A soft warning around 20% remaining is a reasonable
  start.
- Use one unit everywhere: composer, usage page, billing.
- Waiting is a real option. Do not make upgrade the only path forward.
- If usage is metered, teach the meter early, before a mid-task wall does.
- A feature that disappears when the user changes tier or model says so.
