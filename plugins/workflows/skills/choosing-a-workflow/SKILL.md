---
name: choosing-a-workflow
description: Routes a piece of work to the right OpenSpec schema — feature, bugfix, refactor, spike, upgrade, setup, or rapid flow — or to impeccable when only a surface's look or wording changes. Use when an OpenSpec change is about to be created, when asked which workflow or schema fits, when a change already underway looks like the wrong kind of work, or on a raw request that names no workflow, because nothing selects a schema automatically. Raw requests include an outage or bug, something too slow, a new capability or a removal, a version bump, a cleanup or missing tests, a comparison between options, a small fix, and a page that looks or reads wrong. For editing config.yaml, authoring a schema, or CLI setup, use configuring-openspec.
license: MIT
compatibility: Requires the openspec CLI and a repository configured by /workflows:setup.
metadata:
  author: workflows
  version: "2.2"
---

# Choosing a workflow

OpenSpec has **no schema auto-selection**. The schema is fixed at the moment a change is created, and everything downstream — which artifacts exist, which gates must pass, what apply tracks — follows from that one word. A change created without a schema silently gets the project default, `feature-flow`, whatever kind of work it actually is.

**This skill recommends and stops.** Its output is the answer under "What to return". Creating the change, writing an artifact, and starting the work are the person's to choose.

## Preflight

Route only to a schema this repository actually has:

```bash
OPENSPEC_TELEMETRY=0 DO_NOT_TRACK=1 openspec schemas
```

The list comes from wherever this repository plans, which may be a store: a separate repository named on a `Using OpenSpec root` line. When the user names a store, or the work belongs in one while this repository also has its own `openspec/specs/`, add `--store <id>`.

- **It errors about a store** (`unknown_store`, `store_checkout_unbound`) → show OpenSpec's fix and stop. `configuring-openspec` covers stores.
- **Only `spec-driven` is listed, and the root is a store** → setup has not run in the store. Point at `/workflows:setup`, run there, then stop.
- **The command is missing or errors otherwise** → the repository is not set up. Say so and point at `/workflows:setup`, then stop.
- **The seven `-flow` schemas are present** → route below.
- **Only other schemas are present** (`feature`, `hotfix`, `craft-driven`, and the like) → the repository was set up by a release before 0.10.0, which shipped two more levels. Those schemas still work and this skill no longer routes to them. Say so, and point at `/workflows:setup` to install the seven flows.
- **A schema you were about to recommend is absent** → recommend the nearest one the list shows, and say which is missing.

Read `openspec/ROUTING.md` when it exists. A repository may have edited its own router, and the edited version wins over this skill.

## Work that never becomes a change

Check this first.

- **Surface-only work** — how a page, screen, or component looks or reads: layout, copy, colour, motion, accessibility, polish → impeccable, directly: `/impeccable <command> <surface>`. No change. Functionality the work turns out to need becomes a `feature-flow` change, which builds its own surface through impeccable.
- **An effort too big and foggy for one change** → `/wayfinder`. Its cleared map enters `feature-flow` at the proposal.
- **A survey for places to deepen the codebase** → `/improve-codebase-architecture`. Each accepted candidate becomes a `refactor-flow` change.
- **A raw bug report or feature request nobody has verified** → `/triage`. Its `ready-for-agent` briefs become changes.
- **Typos, docs, and lint fixes** → a direct commit.

`/wayfinder`, `/improve-codebase-architecture`, and `/triage` are user-invoked: offer them, because only the user can run them.

## Route — first match wins

The order is triage order, not preference. Classify by what changes, not by how the request is phrased: "add tests" is a `refactor-flow`, "make it faster" is a `bugfix-flow`, and "rework the layout" is impeccable's.

1. **Production is broken now** — incident, outage, users blocked → mitigate first (roll back or flip the flag), then `bugfix-flow` with its Incident section
2. **New repository or project bootstrap** — "init", "scaffold", "set up the project" → `setup-flow`
3. **Something behaves wrong versus intent** — bug, error, crash, regression, "too slow" → `bugfix-flow`
   - Performance work is a bugfix. A measured baseline and a numeric target come before any code changes.
4. **Dependency, framework, or platform version change** — bump, EOL, CVE, "migrate to vN" → `upgrade-flow`
5. **Structure changes but behaviour must not** — clean up, extract, rename, de-dupe, tech debt → `refactor-flow`
   - Coverage backfill is a refactor with no restructure. The guard tests are the deliverable.
6. **An open question answered by building or reading** — "try", "compare", "POC", "feasibility", "which library" → `spike-flow`
7. **New capability or intentional behaviour change**, including removals and deprecations → `feature-flow`
8. **A small code change, one decision wide, touching no contract** → `rapid-flow`

Two branches catch most misroutes. An incident is also a bug, and rule 1 comes first because mitigation comes before diagnosis. A removal feels like a deletion, and rule 7 owns it because removing a capability changes promised behaviour.

When two branches genuinely both match, ask **one** multiple-choice question naming the two candidates and what distinguishes them, then route.

**Work that spans repositories is still one change with one schema.** Classify the whole behaviour, not each repository's share, and create it in the store those repositories share. Say that apply needs every named repository open: a workset in VS Code or Cursor, or `/add-dir` in Claude Code. With no shared store, it becomes one change per repository, each naming the others.

## What to return

Return these five things in this order, each in a line or so:

1. **The schema**, and the rule number that chose it.
2. **The command**, filled in with this work and this schema:
   ```
   /openspec-new-change <the work, in a sentence>, using <schema>
   ```
   Chat-native, because the rest of the chain lives there too. `/openspec-new-change` takes a kebab-case name **or** a description it derives one from, and passes `--schema` through only when a schema is named — so naming it in the sentence is what makes this routing decision stick. Give the terminal equivalent, `openspec new change <slug> --schema <schema>`, only when they are scripting or already have the slug; slugs are lowercase kebab-case, and a leading number is allowed. When the change belongs in a store that a plain command would not reach, end the sentence with `, in the <id> store` (`--store <id>` in the terminal).
3. **The chain**, as artifact ids in order, so they can see what they are committing to.
4. **The gate** — the one artifact that blocks the rest, named in `references/chains.md`.
5. **The guardrail most likely to fire**, from the list below.

For work that never becomes a change, the answer is shorter: where it goes, the command, and what would turn it into a change.

Done when all five are given; the command is theirs to run. If they ask what follows, it is `/openspec-continue-change <change>` once per artifact — one line, not a walkthrough.

## Guardrails — the reclassifications

Missing one of these costs an entire chain done under the wrong discipline.

- **`rapid-flow` → `feature-flow`** the moment a contract appears (specified behaviour, a public API, a data schema, a config key) or a decision grows real alternatives. Stop and recreate.
- **`refactor-flow` → `feature-flow`** when a guard assertion at the external seam has to change. Shallow tests are replaced by design, so only guard tests count.
- **`bugfix-flow` → `feature-flow`** when the fix changes promised behaviour rather than restoring it.
- **`upgrade-flow` → `feature-flow`** for any deliberate behaviour change; an unknown surface gets a `spike-flow` change first.
- **`spike-flow`** code is throwaway and never merges. Learnings graduate through a new `feature-flow` change.
- **Any flow → impeccable** for the surface: a flow builds up to its presentation seam and calls impeccable for everything in front of it, in a slice of its own. A `feature-flow` grill opens with impeccable's `shape`.

De-escalate as readily as you escalate. A `feature-flow` grill that shrinks to one decision should be recreated as `rapid-flow`; one that reveals a question in disguise, as `spike-flow`.

## Where to look

- `references/chains.md` — each flow's chain, gate, and escape hatch, and the rules for driving a chain across sessions and stores. Load once a schema is chosen, to fill in the chain and gate lines of the answer above.
- `references/model-effort.md` — which model and effort each phase wants, the one pin that already executes, and the settings that can defeat it. Load when asked about models, effort, cost, or why a gate produced something shallow.

For configuring OpenSpec itself — `config.yaml` fields, authoring a schema, `.openspec.yaml`, CLI setup, or a config that is being ignored — hand over to `configuring-openspec` rather than answering here.
