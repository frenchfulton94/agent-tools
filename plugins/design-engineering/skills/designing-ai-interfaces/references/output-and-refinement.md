# Output and Refinement

Where generated output lands, and how the user improves it without losing
what they had.

Contents:
- [Where the output lives](#where-the-output-lives)
- [AI inside a host product](#ai-inside-a-host-product)
- [Regenerate, refine, branch](#regenerate-refine-branch)
- [Edits to existing content](#edits-to-existing-content)
- [Several options at once](#several-options-at-once)
- [Cheap passes before expensive ones](#cheap-passes-before-expensive-ones)
- [Bulk and fan-out runs](#bulk-and-fan-out-runs)
- [Structured and interactive output](#structured-and-interactive-output)
- [Generative media controls](#generative-media-controls)
- [Keeping, sharing, exporting](#keeping-sharing-exporting)
- [Feedback](#feedback)

## Where the output lives

A reply in the thread is for reading. A separate object is for keeping.
Decide by what users do after the first generation.

| Container | Use when |
|---|---|
| In the thread | Answers of a few paragraphs, mobile-first use, little demand to keep or export |
| Side pane or artifact | The user iterates on one object across turns, it needs its own toolbar or preview, or the export format matters |
| Report or document surface | Sources and export are the deliverable |
| Canvas | Options need comparing spatially |

- Promoting too early makes simple questions heavy. Too late buries long
  drafts in scroll. Track how often replies get kept to judge it.
- An artifact links back to the message that created it, carries a title and
  version, and can be resized, collapsed, copied, and exported.
- Keep the history of artifacts separate from the history of turns when
  artifacts outlive the thread.
- In the thread, the text stands on its own first. Rich components follow.

## AI inside a host product

When AI is a feature in an existing product, the host owns the output.

- Write results into the host's canonical object. Never leave an AI card and
  the real record side by side as two sources of truth.
- Keep the host's verbs and layout. Update the canvas the user is already
  looking at.
- Keep a visible way back to the non-AI path.
- Mark AI-written content until a person accepts or edits it. After that it is
  theirs.
- In shared documents, mark AI-assisted edits so collaborators can tell.

## Regenerate, refine, branch

Three different tools. Pick by what changed.

| Tool | When | Behaviour |
|---|---|---|
| Regenerate | Same prompt, another attempt | Adds a sibling. Counter and previous/next on the response. Cap stored siblings around three to five |
| Refine | Keep this answer, change one quality | Named transforms on the output. Undo or versions behind it |
| Branch | The prompt or context changes and both paths are worth keeping | Forks the thread, keeps the original, marks the current branch, one step back |

- Say before a retry whether it replaces or adds. Never replace without a way
  back. If users learn that improving destroys, they screenshot first and stop
  iterating.
- Copy, export, and continuation follow the version on screen.
- A blind reroll suits incidental content. For real work, carry the reason
  into the retry or let the user adjust the prompt first. A retry that
  resubmits the identical prompt after a complaint is a failure.
- A structured repair (keep this, change that, within these constraints) beats
  retyping the whole request to fix one line.
- Refinements are three or four named changes: "shorter", "more detail",
  "more formal". An unlabelled "Improve" is a coin flip.
- Prefer a named target or graded level over a vague one-shot.
- Keep restyle (tone, look) separate from restructure (length, order) and from
  changes to substance. Users need to know which kind they asked for.
- If a refinement changes cited claims, the sources update with it.
- One regenerate should be frictionless. A fan-out of many calls should state
  its cost first.

## Edits to existing content

- The selection is the boundary. An edit never spills past it without warning.
- Offer a few dependable actions fitted to what is selected, plus a free
  instruction. Twenty vague verbs is a menu nobody reads.
- The result is a suggestion layer with accept, reject, and refine.
- Show what changed. For code and documents, group the diff into logical edits
  and allow accept or reject per group. A gate nobody can read is not
  oversight, and unreadable diffs train rubber-stamping.
- Small fixes can use inline accept. Large or hard-to-reverse changes preview
  first.
- Deletions are as visible as additions.
- Offer replace and insert-alongside.
- When content is regenerated, comments anchored to it are re-anchored or
  marked orphaned, never silently dropped.

## Several options at once

- Show options side by side when the choice is visual or a judgement call. A
  grid of four suits images; three or four suits text or components. Two is
  thin, eight overwhelms.
- Options must differ meaningfully. Six near-identical variants is one option.
- Select, branch, and "more like this" sit on the option itself.
- The chosen option becomes the base for further work. The others stay
  recallable.
- Do not offer a set of options when the user asked for one quick fix.
- Side-by-side comparison on every reply is noise. Use it when the user is
  choosing between models, prompts, or settings.

## Cheap passes before expensive ones

Two different devices. Do not confuse them.

- **Sample**: a small slice at final quality. One row, one paragraph, thirty
  seconds of audio. It proves what the full run will produce.
- **Draft**: the whole thing at low fidelity. Outline before document, low
  resolution before render. It proves direction.

- Make sampling the default when cost or reach is high. Let users skip it on
  later iterations.
- Show per-item cost and time with the sample so the full run can be judged.
- A draft states what is reduced and is never substituted silently for final
  quality.
- Going from draft to final keeps the same prompt and settings, or says what
  changed.
- Ask the questions a costly run depends on before it starts, not after.

## Bulk and fan-out runs

- Before starting, show the count of what will be touched, a sample of items,
  and whether it can be undone.
- Run a sample before the full run, on the same model and settings the full
  run will use. Say on the sample that it is final quality, and report what
  it measured as a rate: "$0.011 and 2 s per row". A total for ten rows does
  not let anyone judge four thousand.
- State cost and time as a range and, beside it, a hard cap the run will not
  pass: "about $30-45, stops at $50". The range sets expectations; the cap is
  the promise. A metered run needs both, and the user can lower the cap.
- State the scope choices plainly: all, current filter, selection.
- Default to filling empty values and suggesting where an existing value
  differs. Offer no silent-overwrite path.
- If the real count or cost runs well past the estimate mid-run, pause and
  confirm again. At the cap, pause with completed work kept.
- Show per-item status in place, with four distinct states: done, needs
  review, not found, failed. The run summary's counts act as filters.
- Never all-or-nothing. Keep the successes and report the failures with
  reasons.
- Provide undo for the whole run that leaves human edits alone.
- A value the user edits during the run becomes theirs and the run skips it.

## Structured and interactive output

- Use an interactive component when the next action is clearer as a control
  (pick, sort, edit a field) than as text to copy. Use prose for explanation.
- Draw components from the product's own design system. Keep a text fallback
  and a way to copy the data out.
- A generated control that looks clickable and does nothing is a defect.
- Say whether the state of a generated component persists.
- For a generated tool or calculation, show its assumptions.
- Validate structured output and show errors with a fix, instead of claiming a
  format and returning prose.
- A chart links to its data, labels its axes, and notes any truncated scale.
  Refuse or fall back to a table when the data cannot support the chart.
- Code blocks get a correct language label and copy. Run only where a sandbox
  exists. Apply-to-file only through a diff with the target shown.

## Generative media controls

The ladder of control runs: prompt only, a grid of variations, regional edit,
style reference, parameters. Products kept for professional work reach the
later rungs.

- Presets first, with raw parameters behind an advanced panel. Say in plain
  words what each does, and let the user see which dials a preset moves.
- Most people never touch parameters, so the defaults must be good and
  visible. Sticky settings are shown and resettable.
- Do not expose a parameter the backend ignores.
- Regional edits show exactly what will change, leave the rest untouched, and
  offer before/after.
- Keep the prompt and settings of every result one action from reuse.
- Say what an option costs in time or credits beside the option.

## Keeping, sharing, exporting

- Match export to the object: copy for a reply, a file for an artifact, a link
  for collaboration. A single format is rarely enough.
- Before a share link goes live, preview exactly what recipients will see,
  including attachments and prompts. Sessions often hold confidential uploads.
- Links carry a permission level, an expiry, and a revoke that works
  immediately. Public by default is a defect.
- If a recipient can continue the session, say whose budget and tools apply.
- Publishing publicly is its own action with a statement of what becomes
  public and what stays private. It does not sit beside Copy at equal weight.
- Never export what the user never saw.

## Feedback

- Rating controls appear after the answer settles, and never as a forced
  modal.
- A positive rating is one tap. A negative one opens optional reasons fitted
  to the output type, including "wrong source" where sources are shown.
- Confirm receipt, and offer a fix in the same place: regenerate or refine.
- Say what a rating is used for, including training, and whether it judges
  this answer or the product.
- If no pipeline consumes the signal, do not collect it.
- A rating is not the route for reporting harm. Provide a separate one.
