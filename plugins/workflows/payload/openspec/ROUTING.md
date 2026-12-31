# Workflow router

Read this before creating any OpenSpec change. Classify the work, then create
the change with the schema named in the sentence:

    /openspec-new-change <the work, in a sentence>, using <schema>

Naming the schema is what makes the choice stick: OpenSpec selects nothing on
its own. The terminal form is `openspec new change <slug> --schema <schema>`.
Then run `/openspec-continue-change <change>` once per artifact, naming the change each
time.

## 1. Work that never becomes a change

| Work | Where it goes |
|---|---|
| Surface-only work: look, feel, layout, copy, motion, accessibility, polish | impeccable, directly: `/impeccable <command> <surface>`. Functionality it turns out to need becomes a `feature-flow` change |
| An effort too big and foggy for one change | `/wayfinder`. Its cleared map enters `feature-flow` at the proposal |
| A survey for deepening opportunities | `/improve-codebase-architecture`. Each accepted candidate becomes a `refactor-flow` change |
| Raw bug reports and feature requests | `/triage`. Its `ready-for-agent` briefs become changes |
| A decision only someone else can answer | `/to-questionnaire` |
| Which Pocock skill fits | `/ask-matt` |

Tickets a flow published are agent-ready already; never triage them.

## 2. Decision tree (first match wins)

1. **Production is broken now.** Mitigate first: roll back or flip the flag.
   Then open `bugfix-flow` and fill its Incident section.
2. **A new project bootstrap** → `setup-flow`.
3. **Behaviour deviates from spec or intent**, including performance
   regressions → `bugfix-flow`. A raw incoming report goes to `/triage` first.
4. **A dependency, framework, or platform version change** → `upgrade-flow`.
5. **Structure changes and external behaviour must not** → `refactor-flow`.
   Coverage backfill is a refactor with no restructure.
6. **An open question answered by building or reading** → `spike-flow`.
7. **A new capability or intentional behaviour change**, including removals →
   `feature-flow`, the config default.
8. **A small code change, one decision wide, touching no contract** →
   `rapid-flow`. Typos, docs, and lint fixes are a direct commit with no
   change.

## The surface boundary

A surface is anything a person sees or touches: a page, a screen, a component,
its copy, its motion. The surface is an adapter at a presentation seam. A flow
owns everything behind the seam: domain state, data fetching and mutation,
validation, permissions, and the interface the surface consumes. Impeccable
does everything in front of it: components, layout, presentation-only state,
copy, accessibility, and motion.

**Every surface edit is an impeccable call.** A flow makes that call at the
points its schema names. Where impeccable is not installed, stop and say so.

- A behavioural state, such as "permission denied returns an error", is a spec
  scenario. How that state looks and reads is impeccable's.
- An error kind is behaviour; the message a user reads is presentation. Specs
  assert the kind, never the wording.
- When impeccable needs behaviour the seam does not emit (a retry, a state,
  validation, persistence, analytics), the surface work stops. Add the
  scenario and the state behind the seam first. Impeccable presents only what
  the seam already emits.
- A change a surface consumes carries a Presentation seam block in design.md and
  one fixture per emitted state. The surface slice is blocked by the slice that
  builds the seam.
- Impeccable's design hook also scans `.ts` and `.js` edits. Exclude engineering
  directories with `/impeccable hooks ignore-file <glob>`, with the user's
  agreement.

## Work that spans repositories

One behaviour change is one change, however many repositories it touches. When
those repositories plan in a shared OpenSpec store, create the change there:

- Where `openspec/config.yaml` has a `store:` line, every command already goes
  to the store. Create the change as usual.
- Where the repository has its own `openspec/specs/`, name the store in the
  sentence: `/openspec-new-change <the work>, using <schema>, in the <id> store`.
  Then name it again after every `/clear`; the CLI takes it as `--store <id>`.
- Pick the schema from the whole change, not from one repository's share of it.
- Each slice in tasks.md names the one repository it is built in. Apply needs
  every named repository readable: open them together as a workset in VS Code or
  Cursor, or add each one in Claude Code with `/add-dir <path>`.
- The change and its code are committed in different repositories. Push the
  store, or nobody else sees the plan. Archive once every repository's part has
  merged.

With no shared store, open one change per repository, and name the others in each
proposal. `configuring-openspec` covers creating and joining a store.

## Guardrails

- `rapid-flow` → `feature-flow` when a contract appears or a decision grows real
  alternatives.
- `refactor-flow` → `feature-flow` when a guard assertion has to change.
- `bugfix-flow` → `feature-flow` when the fix changes promised behaviour rather
  than restoring it.
- `upgrade-flow` → `feature-flow` for any deliberate behaviour change.
- De-escalate as readily: a feature grill that shrinks to one decision becomes
  `rapid-flow`, and one that turns into a question becomes `spike-flow`.
- When two schemas fit, ask one question naming both, then route.

## Sessions

- Run the planning artifacts in one unbroken window. Changing effort at an
  artifact boundary normally keeps the prompt cache on current models. Changing
  model re-reads the whole window, so do it only when the next artifact needs it.
- At a phase boundary, prefer in order: continue, `/clear`, `/handoff`, a
  subagent, `/compact`.
- Where tasks.md carries a Session line, it records the session shape.
  Single-session work continues in the same window. Multi-session work runs
  each slice in a fresh session: `/clear`, then `/model` or `/effort`, then
  `/openspec-apply-change <change>`, naming the change because clearing removed it.
- `/handoff` writes to the OS temp directory. Name the change in it, and start
  the next session with
  `OPENSPEC_TELEMETRY=0 DO_NOT_TRACK=1 openspec status --change <name> --json`.
- A change ends at archive. Once every box is ticked, the human runs
  `/openspec-verify-change <change>` where it is installed, then
  `/openspec-archive-change <change>`, which merges the delta specs into
  `openspec/specs/`.
