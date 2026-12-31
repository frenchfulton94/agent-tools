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

`/wayfinder`, `/improve-codebase-architecture`, `/triage`, `/to-questionnaire`,
and `/ask-matt` are user-invoked: offer them, because only the user can run them.
Tickets a flow published are agent-ready already and skip `/triage`.

## 2. Decision tree (first match wins)

The order is triage order, not preference. Classify by what changes, not by how
the request is phrased: "add tests" is a `refactor-flow`, "make it faster" is a
`bugfix-flow`, and "rework the layout" is impeccable's.

1. **Production is broken now** (incident, outage, users blocked). Mitigate
   first: roll back or flip the flag. Then open `bugfix-flow` and fill its
   Incident section.
2. **A new repository or project bootstrap** ("init", "scaffold", "set up the
   project") → `setup-flow`.
3. **Something behaves wrong versus spec or intent** (bug, error, crash,
   regression, "too slow") → `bugfix-flow`. Performance work is a bugfix: a
   measured baseline and a numeric target come before any code changes.
4. **A dependency, framework, or platform version change** (bump, end of life,
   CVE, "migrate to vN") → `upgrade-flow`.
5. **Structure changes and external behaviour must not** (clean up, extract,
   rename, de-dupe, tech debt) → `refactor-flow`. Coverage backfill is a
   refactor with no restructure: the guard tests are the deliverable.
6. **An open question answered by building or reading** ("try", "compare",
   "POC", "feasibility", "which library") → `spike-flow`.
7. **A new capability or intentional behaviour change**, including removals and
   deprecations → `feature-flow`, the config default.
8. **A small code change, one decision wide, touching no contract** →
   `rapid-flow`. Typos, docs, and lint fixes are a direct commit with no
   change.

Two branches catch most misroutes. An incident is also a bug, and rule 1 comes
first because mitigation comes before diagnosis. A removal feels like a deletion,
and rule 7 owns it because removing a capability changes promised behaviour.

When two branches genuinely both match, ask one multiple-choice question naming
the two candidates and what distinguishes them, then route.

## The surface boundary

A surface is anything a person sees or touches: a page, a screen, a component,
its copy, its motion. The surface is an adapter at a presentation seam. A flow
owns everything behind the seam: domain state, data fetching and mutation,
validation, permissions, and the interface the surface consumes. Impeccable
does everything in front of it: components, layout, presentation-only state,
copy, accessibility, and motion.

**Every surface edit is an impeccable call.** A flow makes that call at the
points its schema names: a `feature-flow` grill opens with `shape`, and the
surface is built in a slice of its own, after the behaviour behind it. Where
impeccable is not installed, stop and say so.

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
  Cursor, or add each one in Claude Code with `/add-dir <path>`. Say so when you
  name the schema.
- The change and its code are committed in different repositories. Push the
  store, or nobody else sees the plan. Archive once every repository's part has
  merged.

With no shared store, open one change per repository, and name the others in each
proposal. `configuring-openspec` covers creating and joining a store.

## Guardrails

Each of these reclassifies a change already underway. Missing one costs an entire
chain done under the wrong discipline.

- `rapid-flow` → `feature-flow` the moment a contract appears (specified
  behaviour, a public API, a data schema, a config key) or a decision grows real
  alternatives. Stop and recreate the change.
- `refactor-flow` → `feature-flow` when a guard assertion at the external seam
  has to change. Shallow tests are replaced by design, so only guard tests count.
- `bugfix-flow` → `feature-flow` when the fix changes promised behaviour rather
  than restoring it.
- `upgrade-flow` → `feature-flow` for any deliberate behaviour change. An unknown
  surface gets a `spike-flow` change first.
- `spike-flow` code is throwaway and never merges. What it taught graduates
  through a new `feature-flow` change.
- Any flow → impeccable for the surface. See "The surface boundary".
- De-escalate as readily: a feature grill that shrinks to one decision becomes
  `rapid-flow`, and one that turns into a question becomes `spike-flow`.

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
