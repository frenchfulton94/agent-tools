# Trust and Provenance

How the interface shows where an answer came from, how sure the system is,
how it got there, and who or what is speaking. The aim is trust that matches
real reliability, not more trust.

Contents:
- [Order of investment](#order-of-investment)
- [Citations](#citations)
- [Retrieval honesty](#retrieval-honesty)
- [Summary versus synthesis](#summary-versus-synthesis)
- [Confidence and uncertainty](#confidence-and-uncertainty)
- [Caveats](#caveats)
- [Showing reasoning and work](#showing-reasoning-and-work)
- [Disclosure and attribution](#disclosure-and-attribution)
- [Identity: name, avatar, colour, icon](#identity-name-avatar-colour-icon)
- [Personality](#personality)
- [What these patterns cannot do](#what-these-patterns-cannot-do)

## Order of investment

For a product that retrieves: sources first, then explicit uncertainty, then a
path to a human. Add cost, autonomy, and audit signals once the product acts.
These belong in the core spec, not a post-launch pass.

Each layer answers a different doubt. Sources answer "where did this come
from". Visible work answers "what did it do". Confidence answers "how much
should I lean on this". A gate answers "will it act without me". Show the
detail that fits the moment. Showing every log is not transparency.

## Citations

A citation is a verification surface with three jobs: legible per claim,
auditable per answer, correctable when retrieval was wrong.

- Attach the source to the claim that depends on it. A list of links at the
  end forces the reader to work out which link supports which sentence, so it
  reads as unsourced.
- Identify the source by publisher or title, not a bare number. Collapse
  several sources on one claim into a count that can be opened.
- Opening a citation shows the supporting excerpt in place, with publisher and
  title, without leaving the answer. A marker with no preview is decoration.
- Use progressive depth: marker on the claim, preview, then a full source
  panel. Grounded products usually need both the inline marker and the panel.
- Match precision to intent. Exact passage or timestamp for a factual claim;
  a broader list when the user is exploring.
- Give the panel a consistent place, and weight it by how central sources are:
  prominent for research, a drawer for chat.
- Show more detail for external sources than for the user's own files.
- Let users remove a source, narrow to certain sources, and add their own,
  without starting over.
- Feedback needs categories on the individual source: wrong, weak, missing.
- Where sources disagree or differ in quality, say so. Unequal sources should
  not get equal weight.
- Sources lend authority the summary may not deserve. A highlight that does
  not match the cited sentence teaches distrust faster than no citation.
- Skip citation chrome for creative or ungrounded output. Never invent a
  source, and add a "verified" badge only with a real check behind it.
- One path to the sources, not three competing ones.

## Retrieval honesty

- Have an explicit "not found in the sources" result instead of an improvised
  answer.
- State what was searched and how fresh it is: scope, connector, last synced.
- Put retrieval failure and low support in the main answer, not in a drawer.
- Keep a checkable result list behind any single synthesised answer.
- Separate sources the user supplied from sources the system fetched.
- For search by meaning, keep exact-match working for identifiers and quoted
  strings, and show how the query was understood so a misreading can be fixed.
- Say when part of a request was ignored or dropped.
- Cached or stale content carries its age and a refresh that really refreshes.

## Summary versus synthesis

The user needs to know which one they are reading.

- A **summary** compresses without interpreting. State what was summarised,
  link to the original, attach sources, and offer a length choice. For legal,
  scientific, or contractual text, keep key passages verbatim.
- A **synthesis** adds interpretation. Present sourced facts differently from
  inferred conclusions, surface contradictions between sources instead of
  blending them, and let the user check themes or labels before they are
  adopted.
- Automatic summaries suit long routine material: threads, meeting notes.
  They are risky on news, search results, and feeds, where they frame
  interpretation before the reader has seen the source. Label them, and allow
  expand and disable.
- Action items and owners appear only if the source states them.
- A summary never replaces the transcript, and is not written into long-term
  memory without an explicit choice.

## Confidence and uncertainty

Ship a confidence signal only if it varies and changes what the user does.

- Use plain bands ("well supported", "mixed", "thin") on the specific claim,
  not a footer badge on the whole answer.
- Offer a reason on demand: thin evidence, ambiguity, no second source.
- Pair every non-high band with a concrete next step: open this source, run
  this check, ask this person.
- A percentage needs calibration you can show. Without it, "87% confident" is
  an invented number people will believe.
- Confidence never stands in for sources. Where sources exist, support and
  disagreement are the better signal.
- Do not score every sentence, and do not attach verification prompts to every
  answer. Both train people to ignore them.
- Giving every answer the same visual weight regardless of support misleads by
  omission.

Fit the display to the kind of output:

| Output | Show |
|---|---|
| Classification | The top few candidates with relative support |
| Forecast | A range or interval, never a single line |
| Estimate | Bounds |
| Extraction | The source span the value came from |
| Simulation | Labelled hypothetical, assumptions listed, more than one scenario |
| Match or merge | A review step. Never merge automatically on score alone |
| Learned pattern | The observations it came from. Model confidence is not human validation |

An automated check on generated output is a signal, not a final gate. For
high-stakes claims the final gate is a person.

## Caveats

Assume the standing "AI may be wrong" line is unread, like terms of service.

- Never count it as the safeguard.
- If used, place it beside the output at the point of decision, not in a
  footer or splash screen.
- Make it specific to the content: "check the dates", "figures are from 2024".
- Blanket warnings, including bias warnings with poor precision, teach people
  to ignore all warnings. Warn when there is a concrete signal and attach a
  next step.

## Showing reasoning and work

Treat visible reasoning as a designed summary of the work, not as the model's
true process and not as proof.

- Three different things: the plan (what it will do), the log (what it did:
  tools, inputs, results), and the evidence. Keep them distinguishable so
  proposed is never mistaken for done.
- Default depth follows task weight. None for a quick answer, a one-line
  summary for a lookup, full steps for planning, tool use, and long runs.
- Collapsed by default once the answer exists, with a step count. The answer
  always stands alone whatever the panel's state.
- Steps are discrete and numbered, one move each. Walls of thinking text help
  nobody.
- Each tool call shows its name, a readable input, status, a short result, and
  expandable detail. Anything that spends, contacts people, or changes data
  must be inspectable. Small internal helpers can stay folded.
- Where reasoning narrates a cause for a consequential decision, be careful: a
  plausible wrong narrative can create liability and false assurance.
- "Based on your data" is not an explanation.
- Explanations do not disappear when the answer turns out wrong.
- In voice, one sentence: the current action and the next checkpoint.

## Disclosure and attribution

- Decide by product type. An AI-native product may need no per-item label. A
  product mixing human and machine content marks the machine content, so users
  do not pass it off unknowingly. An agent in a conversation is always
  labelled.
- Label with a verb: "summarised by AI", not a generic badge. It tells the
  reader what to check.
- Name the actor on every message and action, and keep the tag through a
  handoff so the switch point is traceable.
- Attribution says which agent or model, and which person approved. A bare
  "AI" label is not enough for an audit, and attribution should survive
  export and merge.
- Never present machine output as human-typed, never simulate a person, and in
  support give an easy route to one.
- An agent acting through a user's account is marked as acting on their
  behalf, not shown as the user.
- With several agents, give each a stable name, owner, and declared
  capabilities, with revoke reachable from the same place.
- Label realistic synthetic media by default. Visible labels serve viewers;
  embedded provenance serves later verification. Use both where you can.
- Disclosure is not consent.
- An activity record for users is a short readable timeline. The compliance
  log is a deeper export. Neither holds raw secrets, and both have retention
  limits.

## Identity: name, avatar, colour, icon

There is no standard, and several conventions are wearing out.

- **Name**: whatever the style, it must be unambiguous that this is an AI. The
  capability a name implies should match what the system can do. Human names
  that overpromise backfire at the first failure.
- **Avatar**: it signals state, anchors which actor is speaking, and sets
  expectations through how human it looks. Prefer abstraction. Realism implies
  competence the system may not have. Make state changes unmistakable.
- **Colour**: purple gradients are convention, not meaning, and now also read
  as a sign of generated design. Never rely on colour alone. Treatments that
  mark things as "AI" will date; an AI-native product may need none.
- **Icon**: the bare sparkle is overused to the point of meaning nothing. Pair
  any AI icon with a text label, and use familiar icons for familiar actions.
  A sparkle is not a send button.
- Reserve whatever AI treatment you choose for AI content only.
- Name, avatar, and personality should agree with each other.

## Personality

Every model has a personality, so "neutral" is not on offer. Design it.

- A recognisable core with bounded flexing by task.
- Warmth never overrides accuracy or a refusal. Agreeableness that drops the
  ability to disagree is a defect; evaluate for it.
- If routing to another model changes the tone, say so, or it reads as
  instability.
- Memory amplifies attachment. Do not invite long-term companionship unless
  that is the safeguarded purpose of the product.
- User-set tone and persona are a different thing from the assistant's own
  character. They change voice and framing, never safety policy or scope.
- A persona must not claim credentials the product cannot stand behind.
- Preview what a tone setting does before it applies everywhere. A preset
  that changes nothing detectable is theatre.
- When custom instructions, memory, and system policy conflict, show which one
  won, or users conclude their settings are ignored.

## What these patterns cannot do

They build trust in capability. They do not establish trust in the product's
intent or incentives, and they are not security: an activity indicator does
nothing against instructions hidden in content the system reads. See the
injection section of `agent-oversight.md`.
