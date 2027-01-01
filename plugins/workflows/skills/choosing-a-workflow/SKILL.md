---
name: choosing-a-workflow
description: Routes a piece of work to the right OpenSpec schema — feature, bugfix, refactor, spike, upgrade, setup, or rapid flow — or away from any schema — to impeccable when only a surface's look or wording changes, to a Layers skill for product discovery, and to a Brad Frost skill for a design-system survey. Use when an OpenSpec change is about to be created, when asked which workflow or schema fits, when a change already underway now looks like the wrong kind of work, or on the raw request with no workflow named at all — an outage or a bug, something too slow, a new capability or a removal, a version bump, a cleanup or missing tests, a comparison between options, a small fix, a page that looks or reads wrong, a product people find confusing, a move onto a design system — because nothing selects a schema automatically. For editing config.yaml, authoring a schema, or CLI setup, prefer configuring-openspec.
license: MIT
compatibility: Requires the openspec CLI and a repository configured by /workflows:setup.
metadata:
  author: workflows
  version: "2.4"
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

## Route

The routing rules live in one file, the router. Read it in full before naming a schema:

1. `openspec/ROUTING.md` in this repository, when it exists. The repository may have edited it, and its version wins.
2. Otherwise the plugin's own copy: `${CLAUDE_PLUGIN_ROOT}/payload/openspec/ROUTING.md`.

Check its "Work that never becomes a change" section first, then take the first match in its decision tree. When the work spans repositories, follow its section on that too.

Done when you can name the rule that matched, or the row that says the work needs no change. When two rules genuinely both match, ask the one question the router describes, and route on the answer.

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
5. **The guardrail most likely to fire**, from the router's Guardrails section.

For work that never becomes a change, the answer is shorter: where it goes, the command, and what would turn it into a change. That covers surface-only work, product discovery, and design-system surveys; the router's first section names the skill for each.

Done when all five are given; the command is theirs to run. If they ask what follows, it is `/openspec-continue-change <change>` once per artifact — one line, not a walkthrough.

## Where to look

- `references/chains.md` — each flow's chain, gate, and escape hatch, and the rules for driving a chain across sessions and stores. Load once a schema is chosen, to fill in the chain and gate lines of the answer above.
- `references/model-effort.md` — which model and effort each phase wants, the one pin that already executes, and the settings that can defeat it. Load when asked about models, effort, cost, or why a gate produced something shallow.

For configuring OpenSpec itself — `config.yaml` fields, authoring a schema, `.openspec.yaml`, CLI setup, or a config that is being ignored — hand over to `configuring-openspec` rather than answering here.
