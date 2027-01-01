# Seven flows, each job given to the skill that does it best

OpenSpec owns which documents a change has, validates them, and merges
behaviour into `openspec/specs/`. Matt Pocock's skills (mattpocock-skills 1.3.2)
own how a change is decided, named, designed, sliced, tested, and diagnosed.
Addy Osmani's agent-skills (0.6.17) do the six jobs Pocock's set has no skill
for. Jamie Mill's Layers settles what a surface is of: its objects and its
flow. Impeccable (4.10.0) does all surface work after that. Brad Frost's
design-system skills survey and plan outside a change, and the router sends
work to them.

| Schema | Use when | Chain |
|---|---|---|
| `feature-flow` | A new capability or intentional behaviour change (the default) | grill → proposal → specs → design → tasks |
| `bugfix-flow` | Behaviour deviates from spec or intent; incidents after mitigation | diagnose → specs → tasks |
| `refactor-flow` | Structure changes and external behaviour must not | grill → design → tasks |
| `spike-flow` | A timeboxed question answered by building or reading | question → findings |
| `upgrade-flow` | A dependency, framework, or platform version change | inventory → surfaces → tasks |
| `setup-flow` | Bootstrapping a new project | decisions → tasks |
| `rapid-flow` | A small code change, one decision wide, touching no contract | proposal → tasks |

`ROUTING.md` picks between them. `/workflows:setup` installs the schemas, the
`flow-design` agent, the router, and the config.

## Prerequisites

1. The mattpocock-skills, agent-skills, and impeccable plugins.
   `/workflows:setup` enables all three, and no other plugin.
2. Seven Layers skills and four of Brad Frost's, which are plain skills and
   not plugins. `/workflows:setup` installs them into `.claude/skills/` and
   records them in `skills-lock.json`. Commit both.
3. `/setup-matt-pocock-skills`, run once by a human, so `docs/agents/` exists.
4. On a project with a user interface: `/impeccable init`, once. A flow stops
   rather than build a surface without impeccable.

## What the flows call

From mattpocock-skills, through the Skill tool: grilling, domain-modeling,
codebase-design, prototype, research, diagnosing-bugs, tdd, code-review, pr, and
wizard. code-review is always called as `mattpocock-skills:code-review`, because
Claude Code has a built-in skill of that name. Pocock's user-invoked skills are
offered to the human because no skill can
call them: `/triage`, `/wayfinder`, `/improve-codebase-architecture`,
`/to-tickets`, `/implement-spec`, `/grill-with-docs`,
`/setup-matt-pocock-skills`, and `/retro`.

From agent-skills, through the Skill tool, each at one fixed point:

| Skill | Job | Why not Pocock's |
|---|---|---|
| security-and-hardening | Threat model at specs, when a change crosses a trust boundary | No security skill |
| doubt-driven-development | A fresh reviewer attacks the design before sign-off | No design challenge |
| code-review-and-quality | One defect-hunting review per change, tests first | code-review checks standards and spec, not correctness |
| performance-optimization | Baseline, then keep or revert, for a performance fix | No measurement discipline |
| source-driven-development | Code written from current official documentation | research gathers facts; nothing binds the code to them |
| constraint-driven-development | CONSTRAINTS.md and gates proven to fail | No quality-bar skill |

The rest of agent-skills is deliberately not called. Its interview, planning,
TDD, and debugging skills overlap Pocock's stronger ones, and two skills at one
step compete.

From Layers, through the Skill tool, at one point: the `feature-flow` grill of
a change with a surface calls layers-intro, layers-conceptual-model, and
layers-interaction-flow before impeccable's `shape`. They settle the objects,
their states, and a breadboard of places and failure paths, recorded in
grill.md's Model and flow section and saved to `docs/layers/`, where the next
change starts from them. The brief, the specs, and the Presentation
seam all inherit those states, and the surface slice is checked against the
breadboard. Pocock's domain-modeling still owns every term, and impeccable
still makes every surface edit.

Routed to, never called by a flow. Each Layers session saves its decisions to
one file per layer under `docs/layers/`; `ROUTING.md` lists the file names.

| Skill | When `ROUTING.md` sends work there |
|---|---|
| layers-orient, then layers-observed-behaviour, layers-user-needs, or layers-product-strategy | Product discovery before a change exists, or an existing product that confuses people |
| ds-adoption-plan | Moving bespoke UI onto a design system; each wave becomes a change |
| ds-inspection, ds-token-architecture | A health check of a design system or its tokens |
| ds-ai-rails | Getting agents to build from the design system the project has |

The rest of both sets is deliberately not installed. layers-domain repeats
domain-modeling. layers-surface, ds-ascii, and product-inspection repeat
impeccable's `shape` and `audit` and the three reviews. vibe-killer,
product-to-storybook, and storybook-to-product edit surfaces or ship outside a
flow. Frost's limits skills write hooks into the home directory and forbid the
closing offers every flow makes.

From impeccable, through the Skill tool: `shape`, the surface build, `audit`,
`polish`, `extract`, `generate`, and `init`:

| When | Call |
|---|---|
| A `feature-flow` grill, for a change with a surface | `shape <surface>`, given the Model and flow section: the brief names the states the module must emit |
| A surface slice at apply | build the surface against design.md's Presentation seam block, check it against the breadboard, then `audit`, then `polish` |
| A `bugfix-flow` fix that adds a state | present the state from its fixture, then `audit` |
| A `refactor-flow` slice that restructures surface files | `extract`, with every rendered state unchanged |
| An `upgrade-flow` surface classed rendered | `audit` before the bump and after it |
| A `spike-flow` question about look | `generate` or `shape`, with no change |
| A `setup-flow` project with a user interface | `init` |

The `flow-design` agent drafts the design artifact for `feature-flow` and
`refactor-flow` on the top model, so the planning session can stay cheaper.

## Escape hatches

- `skip_specs: true` in a `bugfix-flow` change whose spec already covered the
  case. OpenSpec sets it by itself for a schema with no `specs` artifact.
- `retire_capabilities: true` when a change removes a capability's last
  requirement.
- Skipping an interview writes a one-line stub file holding the reason and the
  date. The CLI reads no other skip flag.

## Upgrading from an earlier release

Earlier releases shipped a single bridge schema, then two further levels
(`standard` and `advanced`) beside this one. Their schemas and agents are listed
in the plugin's `retired.json`. Setup offers to delete each one only when this
plugin installed it, nobody has edited it, and no open change still uses it;
anything else stays and keeps working. `bugfix-flow` keeps its name and its
`diagnose` artifact, so in-flight bugfix changes keep resolving.
