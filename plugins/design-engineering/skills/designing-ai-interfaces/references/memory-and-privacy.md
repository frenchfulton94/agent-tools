# Memory and Privacy

What persists after the session, who else is affected, and where the user
sees and changes it.

Contents:
- [Two things that need separate surfaces](#two-things-that-need-separate-surfaces)
- [Memory](#memory)
- [Scope](#scope)
- [Private sessions](#private-sessions)
- [Data use and training](#data-use-and-training)
- [Capturing other people](#capturing-other-people)
- [Connectors](#connectors)
- [Learning from behaviour](#learning-from-behaviour)

## Two things that need separate surfaces

- **Declared**: instructions, tone, and profile the user wrote.
- **Inferred**: facts the system picked up.

Only the second should feel automatic. Mixing them hides what was written
from what was guessed, so label each item by origin and keep them apart. Also
separate who the user is (facts) from how they want to be addressed
(preferences).

## Memory

The minimum: a visible list where every item can be viewed, edited, and
deleted. If only one control ships, ship that. Add pause and reset before
adding more aggressive learning.

- One place lists everything stored, with count and search. Each item shows
  its exact text, origin, and when it was last updated or used.
- Mark the moment of capture in the conversation ("saved to memory") with a
  route to review it.
- Show when a memory shaped an answer.
- Deletion takes effect on the next turn.
- **Pause** stops new learning. **Reset** wipes. They are different controls,
  and each says what happens to existing items: kept, hidden, or erased.
- Reset does not require deleting the account.
- Show "nothing remembered yet" as a real state.
- Explain why each sensitive field is asked for.
- If the system deprioritises or expires memories, say so with a date.
- Recalling something the user asked to forget is the failure that ends
  trust in the feature.
- Memory that changes answers with no settings entry, and delete only through
  support, are both defects.

Automatic learning with a visible list, or explicit save, is a product bet.
See the call in SKILL.md. Stay light on memory for one-off sessions, shared
devices, regulated data, or anywhere nobody can review what was learned.

A useful health signal: how often users edit or delete memories.

## Scope

A fact saved in the wrong scope leaks: personal details into work documents,
one person's preferences into a shared workspace.

- Scopes are this conversation, this project or workspace, or everywhere. Use
  labels that cannot be confused with one another.
- Default to the narrowest scope that works. Widening is an explicit action,
  and narrowing is one step.
- At save time, show the exact text and who else will see it. Project memory
  is shared with project members.
- Never promote silently from a narrow scope to a wider one.
- Where a personal setting and a team setting could both apply, show which is
  active and why.
- Label personal against workspace memory everywhere it appears.
- A pasted secret must not default into long-term memory.

## Private sessions

A session that neither reads nor writes memory.

- The mode is unmistakable for the whole session, not only on entry, with one
  plain line stating the rules.
- Prompts, files, and outputs are kept out of memory, personalisation, and
  training, and the interface says what is retained and for how long.
- Connectors load with reduced scope, with a summary of what is disabled.
- If policy already forces this behaviour, do not show a toggle that implies
  a choice.

## Data use and training

- Retention (for support and operations) and training are separate controls.
  One changes without the other.
- State the default and what it means beside the control, not only in a
  policy. The conservative default is not training on user data.
- If the product never trains on user data, say so in settings. A missing
  toggle otherwise reads as missing privacy.
- Declining training must not disable the core product.
- Put these controls in an obvious privacy area, linked from memory and
  history. Hard-to-find retention defaults are a dark pattern.
- Say how long deletion takes and what remains: backups, derived indexes,
  admin logs. Say the scope and delay of a "do not train" setting.
- Export in a format that lets someone leave.
- Never show a control that legal or engineering cannot honour.
- For a tool that keeps nothing, one clear line saying so is enough.
- Keep attachments out of training by default.

## Capturing other people

Recording, transcription, and voice or likeness cloning involve people who
are not the user.

- Opt in before capture. Silence is not consent.
- Recording, training on the recording, and sharing it are three separate
  grants.
- Every participant is told, not only the person who started it. An admin
  policy does not replace telling each individual.
- A persistent indicator sits on the surface where capture happens, visible
  to everyone present and on by default. Where there is no screen, use light,
  sound, or vibration.
- For always-on devices, the start and end of a capture session are equally
  obvious, with an acknowledgement at both and an automatic end after
  silence. A small light does not count.
- Withdrawal is easy and says what will and will not be deleted.
- Never auto-save a transcript without consent.
- Voice cloning needs verified consent from the voice's owner before
  training, and labelled or watermarked output.
- On shared devices, identify the speaker before scoping answers, permissions,
  or billing, show the active profile, and fall back to a guest mode when
  identification is uncertain.

## Connectors

- Say which sources are linked, what each may do, and whether the system is
  reading or changing things.
- Offer a picker for which folders, workspaces, or accounts are in scope.
- Discover connectors in context, at the moment a request needs one.
- Prefer a standard authorisation flow with a permission preview over a
  pasted token.
- Show connector health, last synced time, and revoke.
- Name a connector failure in the flow, with retry, reconnect, or attach
  manually. A blank result must never imply success.
- When context moves between apps, show the payload in readable form and let
  the user edit it first. People cannot consent to what they cannot read.
  Exclude secrets unless explicitly included.

See `agent-oversight.md` for permissions on actions and for untrusted content
arriving through connectors.

## Learning from behaviour

- Say what is being learned, and give visible controls and a reset. The risk
  is a product that narrows around the user's past.
- Explicit user choices always outrank learned ones.
- A recommendation gives a short reason and can be dismissed. With no signal,
  fall back to general defaults and do not pretend to personalise.
- A pattern inferred from past decisions cites the decisions it came from.
- A prediction about a person is not shown to them as a label or used against
  them.
- A tag or label that reveals a private inference must not appear in a shared
  space.
