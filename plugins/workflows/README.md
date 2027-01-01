# workflows

Sets up one OpenSpec workflow in a project, in one command: seven change-type schemas with
a router between them, the three plugins their steps call, and eleven design skills
from two sources that are not plugins.

## Install

    claude plugin marketplace add frenchfulton94/agent-tools --scope project
    claude plugin install workflows@agent-tools --scope project

`--scope project` writes to the repository's `.claude/settings.json`, which you commit so the
setup travels with the repo instead of living on one workstation.

## Use

    /workflows:setup [--check] [--dry-run]

Setup asks no questions about what to install: there is one workflow. It detects the
repository's state, shows you a plan, and writes nothing until you approve it. Re-running
is safe and is how you take updates: it records what it installed in
`.claude/workflows.json`, so a later run can refresh its own files while leaving anything
you have edited exactly as you left it. `--check` reports drift read-only and changes
nothing.

Once a repo is set up, `choosing-a-workflow` routes a piece of work to the right schema,
to impeccable when the work is only about how a surface looks or reads, or to a Layers or
Brad Frost skill when the work is discovery or a design-system survey — it names the
schema, the filled-in `/openspec-new-change` command that creates the change with that
schema, the artifact chain, and the guardrail most likely to force a reclassification, then
stops. `configuring-openspec` covers the configuration surfaces themselves.

## OpenSpec version

Written against OpenSpec 2.x (checked on 2.5.0). 2.0 replaced the `/opsx:*` command files with skills:
the guidance names `/openspec-new-change`, `/openspec-continue-change`, and
`/openspec-apply-change`, not `/opsx:new` and the rest. A project that still carries 1.x
files needs `openspec update` (preview it with `--dry-run`) to get those skills. That
command also migrates the machine-global `config.json` the first time it runs, which is
the one machine-wide change a project command can make; setup itself never runs it.
The routed flows use `new` and `continue`, which sit outside the `core` profile — setup
warns when the machine profile lacks them.

`configuring-openspec` also covers what 2.1 to 2.5 added: machine-wide skills, the
`/openspec` router skill, lifecycle actions, presets, and per-worktree store checkouts.
Setup configures none of these, and carries your own settings for them over unchanged.

## Planning across repositories (beta)

An OpenSpec *store* is a repository of plans that several code repositories share. Once a
repository's config has a `store:` line, OpenSpec reads schemas and config from the store
and ignores local ones. Setup follows that, and a run writes only to the repository it is
in:

1. Create or clone the store, and register it: `openspec store setup` or
   `openspec store register`. Setup never does this, because it changes your machine.
2. Run `/workflows:setup` in the store, then commit and push. This installs the flows, the
   config, and the router.
3. Run `/workflows:setup` in each code repository. This installs the agent, the plugins,
   and a copy of the router, and checks the store without writing to it.

The flows name the repository each slice belongs to when a change spans several. To open
the store and the code together, save a *workset* and open it in VS Code or Cursor.
OpenSpec cannot open one in Claude Code at present, so use `/add-dir` there.
`skills/configuring-openspec/references/stores-and-worksets.md` has the details.

## What it installs

| Piece | What |
|---|---|
| Schemas | `feature-flow`, `bugfix-flow`, `refactor-flow`, `spike-flow`, `upgrade-flow`, `setup-flow`, `rapid-flow` |
| Router | `openspec/ROUTING.md`, and one line in `CLAUDE.md` pointing at it |
| Agent | `flow-design`, which drafts `design.md` on the top model |
| Config | `openspec/config.yaml`, rewritten from the shipped example with your project-specific text carried forward |
| Plugins | `mattpocock-skills`, `agent-skills`, and `impeccable` — the three the flows call, and no other plugin |
| Skills | Seven from [Layers](https://layers.jamiemill.com) and four from [Brad Frost's skills](https://github.com/bradfrost/skills), copied into `.claude/skills/` and recorded in `skills-lock.json` |

Each job goes to the source that does it best:

- **OpenSpec** owns which documents a change has, validates them, and merges behaviour into
  `openspec/specs/` at archive.
- **Matt Pocock's skills** drive every step: the interview, the glossary and ADRs, module
  design, slicing, TDD, diagnosis, the standards-and-spec review, and the PR body.
- **Six of Addy Osmani's agent-skills** do what Pocock's set has no skill for: a threat
  model, a fresh-context challenge to the design, one defect-hunting review per change,
  keep-or-revert performance work, code written from current documentation, and a written
  quality bar.
- **Layers** settles what a surface is of before anyone shapes it. A `feature-flow` grill
  calls three of its skills at one point, for the objects a person acts on, their states,
  and a breadboard of places, affordances, and failure paths. Four more are routed to for
  product discovery outside a change. Layers keeps its results in the conversation unless
  told otherwise, so the router and the grill both tell it to save: one file per layer
  under `docs/layers/`, updated in place.
- **Impeccable** does all surface work. A flow builds up to a presentation seam and calls
  impeccable for everything a person sees or touches. It shapes the surface from what
  Layers settled, and makes every edit.
- **Four of Brad Frost's skills** survey and plan design-system work, and no flow calls
  them: `ds-adoption-plan`, `ds-inspection`, `ds-token-architecture`, and `ds-ai-rails`.
  The router sends work to them, and what they find comes back as changes.

Both new sources ship more than setup installs. `layers-domain` repeats Pocock's
domain-modeling. `layers-surface`, `ds-ascii`, and `product-inspection` repeat
impeccable and the reviews the flows already run. `vibe-killer`, `product-to-storybook`,
and `storybook-to-product` edit surfaces or ship outside a flow. Frost's limits skills
write hooks into your home directory. Install any of them yourself with `npx skills add`.

`payload/openspec/README.md` says which skill runs at which step.

## Using it on an existing project

Setup is the same command: it adds the flows beside what is there and never touches
`openspec/specs/` or `openspec/changes/`. Three kinds of work come up on a project that
already has users and a user interface, and the router sends each to a skill:

| You want to | Start with | What comes back |
|---|---|---|
| Find what confuses people: unclear objects, inconsistent names, dead-end flows | `/layers-intro`, then `/layers-orient` | The weakest layer and the Layers skill for it, saved under `docs/layers/`; each decision that changes behaviour becomes a `feature-flow` change |
| Fix how a screen looks or reads, with no behaviour change | `/impeccable audit <surface>`, then the command it recommends | Surface edits, no change needed |
| Move bespoke UI onto your design system | `/ds-adoption-plan` | A schedule in waves; each wave becomes a `refactor-flow` or `feature-flow` change |
| Check the design system itself, or its tokens | `/ds-inspection`, `/ds-token-architecture` | A report and a work order; each item becomes a change |
| Make agents build from the design system you have | `/ds-ai-rails` | An assessment, then a setup you approve, then a verified pilot |

Run `/impeccable init` once first, and `/impeccable document` so `DESIGN.md` records the
visual system that already exists. The three `ds-*` skills that need a design system say so
when there is none. A new feature on an existing project needs none of this by hand:
`feature-flow` calls Layers and impeccable itself.

## Coming from 0.9.x

0.10.0 removed the `standard` and `advanced` levels, the general-purpose and
stack-specific plugin layers setup used to install (including the Apple-native layer),
the `TOOLS.md` step, and the dependency on `meta-skills`. On a repository set up at a
removed level, a re-run:

- installs the seven flows beside what is there and makes `feature-flow` the default
  schema for new changes — open changes keep the schema they were created with;
- lists that level's schemas and agents for retirement, and deletes only the ones you
  approve, one by one; a file you edited, or one an open change still uses, is never
  offered;
- leaves every plugin that level enabled exactly as it is.

## Coming from 0.11.x

0.12.0 adds the skills row above and a Layers step to the `feature-flow` grill. A re-run
installs the eleven skills, refreshes `feature-flow`, and offers the new router. Layers
sessions now write to `docs/layers/`, a folder setup never creates or touches. A skill of
the same name already in `.claude/skills/` or `.agents/skills/` is left as it is. Changes
already past their grill are unaffected: an empty Model and flow section blocks nothing.

## Coming from 0.10.x

0.11.0 fixes setup in a repository that plans in a store. Earlier releases copied the
schemas into the code repository, where OpenSpec does not read them, replaced its
`config.yaml`, and left the `zz-workflows-setup-probe` change behind in the store while
reporting it removed. If you ran one there, delete that change from the store, then re-run
setup in the store and in the code repository. It offers to delete the unused copies.

## What setup does

1. Detects repo state, already-decided settings, and the machine's OpenSpec profile.
2. Shows a plan and waits. Nothing is written before you approve it.
3. Applies, in order: `openspec init` (only if absent) → schemas → agents → retired names,
   each approved → `config.yaml` → router and the `CLAUDE.md` line → plugins → skills → records what
   it installed in `.claude/workflows.json` → verification.
4. Reports what happened, what was skipped and why, and which human steps remain.

## What it will not do

- **Install a skill over one you already have.** A skill folder of the same name under
  `.claude/skills/` or `.agents/skills/` is yours, and setup skips it.
- **Install a skill outside the repository.** The skills go in at project scope. Brad
  Frost's own instructions install into your home directory with `-g`; setup does not.
- **Overwrite a value already in `.claude/settings.json`.** A plugin you disabled on
  purpose is left exactly as you set it — setup only fills in keys you have not decided
  yet.
- **Touch `openspec/specs/` or `openspec/changes/`.** Those are your work product;
  setup manages the schema and configuration layer around them, never their contents.
- **Replace one of your schemas or subagents without naming it in the plan first.** A
  same-name collision is shown before you approve, never applied silently. That includes a
  file setup itself installed and you have since edited: the plan records the content it
  wrote, so your change makes the file yours, and a re-run reports it instead of reverting
  it. Only a file still byte-identical to what setup wrote is refreshed automatically.
- **Run `openspec init` over an existing `openspec/` directory.** Only a repo with no
  `openspec/` at all gets initialized.
- **Write to a store from a code repository.** It tells you what the store lacks and where
  to run setup instead.
- **Install OpenSpec's skills machine-wide.** On a repository with no `openspec/`, setup
  runs `openspec init --scope project`, so the skills land in the repository. OpenSpec's
  own default would put them in your home directory for every project.
- **Write `openspec config profile`.** That value is machine-global — shared by every
  project you run OpenSpec in on this machine, not scoped to this repo — so setup
  reports its current value and leaves the decision to you.
- **Transmit anything.** Every `openspec` invocation this plugin makes sets
  `OPENSPEC_TELEMETRY=0` and `DO_NOT_TRACK=1` — the scripts on every spawn they make, and
  the skills, flows, and agent on every command they tell an agent to run. OpenSpec's own
  `openspec-*` skills are not part of this plugin and follow your machine's setting. Setup
  runs the `skills` installer with `--no-telemetry`. One thing is outside setup's reach:
  Brad Frost's `ds-*` skills fetch a public lesson list from learn.bradfrost.com when you
  run them, and stop when you ask them to leave lessons out.

## Human steps setup cannot do

| Step | Why |
|---|---|
| `/mattpocock-skills:setup-matt-pocock-skills` | An interview whose value is your answers; marked human-only upstream |
| `/impeccable init` | An interview that writes `PRODUCT.md`; only for a project with a user interface |
| `/reload-plugins` | Activates plugins a shell command installed in the running session |

Re-run `/workflows:setup` after the first and it folds the tracker doc into your config.

## For teammates

A committed `.claude/settings.json` does not install plugins for anyone else. After
cloning a configured repo, install this plugin and run `/workflows:setup` — reconcile
mode installs only what is missing.

## Verification and limits

- I1 (`openspec/specs/` and `openspec/changes/` are never modified, moved, or deleted) is
  checked on every run by `verify.mjs`, which `tests/workflows-verify.test.ts` covers.
- I3 (a plugin id you have already decided is skipped, never installed over) is covered by
  `tests/workflows-plan.test.ts`. The same file covers the skills split, and
  `tests/workflows-install-skills.test.ts` covers the installer's command line with a
  stubbed runner. The real `skills` CLI (1.13.1) was run once by hand against Layers, and
  never from a test.
- **Neither new source has a release to pin.** Layers and Brad Frost's skills publish no
  versions or tags. The flows were written against the commits in `payload/skills.json`,
  and setup installs whatever each repository holds that day. `skills-lock.json` records
  the commit you got.
- **The `docs/layers/` saving is an instruction, not a mechanism.** The router and the
  grill tell the agent where to save. A Layers skill started by slash command in a session
  that never read the router will still ask where to save, or keep it in the conversation.
- **The Layers step has not been run through a real change.** The grill's wording was
  written against the three skill files and checked by the unit suite, not by a session.
- **I2 and I6 have no test of their own.** They say that an existing schema is never replaced
  without being named first, and that a re-run refreshes setup's own untouched files and
  reports everything else. Only the retirement half of that ownership check is tested, in
  `tests/workflows-plan.test.ts`.
- **I4 is partly tested.** `tests/workflows-config-facts.test.ts` covers dropping text an
  earlier release shipped. The `config.yaml` backup path, the artifact-id union, and
  unmatched-rule preservation have no test.
- **The setup skill's own orchestration is unverified end to end.** `claude -p
  --plugin-dir` cannot drive it: the approval gate — nothing is written before you approve
  the plan — cannot complete inside one `-p` turn. The prose in `skills/setup/SKILL.md`
  has been reviewed, not executed, and 0.10.0 rewrote it.
- Store support was checked by running `detect`, `plan`, and `verify` against OpenSpec 2.5.0
  in a store, a store-only repository, and a dedicated checkout. The unit suite covers the
  same cases with a stubbed CLI. The flows have not been run through a real change that
  spans repositories.
- The Windows `%APPDATA%` config path is reasoned from the OpenSpec CLI's source and
  this plugin's own docs. It has never been run on Windows.

## Development

    bun test                      # unit suite
    bun run audit                 # marketplace/skill-shape audit
    claude plugin validate plugins/workflows --strict

Run all three by hand before a release: this repository has no CI configuration and no
end-to-end suite.
