# The seven chains

Fills in the chain, gate, and hatch lines of a routing answer, and holds the rules for driving
a chain afterwards. What each artifact asks for, and which skill each step calls, is in the
flow's own `openspec/schemas/<flow>/schema.yaml`; read it there when someone asks.

Contents:

- [Chains and gates](#chains-and-gates)
- [What is `ready`, and what is only `done`](#what-is-ready-and-what-is-only-done)
- [Driving a chain](#driving-a-chain)

## Chains and gates

The gate is the one artifact that blocks the rest. Every flow ends in `apply`, which is an
operation rather than an artifact, so it never appears as an artifact id.

| Flow | Chain | Gate |
|---|---|---|
| `feature-flow` (the config default) | `grill → proposal → specs → design → tasks` | The grill: facts are the agent's job, decisions are the user's |
| `bugfix-flow` | `diagnose → specs → tasks` | A red feedback loop. No red command, no hypotheses |
| `refactor-flow` | `grill → design → tasks` | Agreed guard tests at the external seam |
| `spike-flow` | `question → findings` | A hard timebox and answer criteria |
| `upgrade-flow` | `inventory → surfaces → tasks` | The research file. Applies-to-us verdicts wait for it |
| `setup-flow` | `decisions → tasks` | The stack decisions, each with its ADR |
| `rapid-flow` | `proposal → tasks` | The contract check in `proposal.md` |

- `feature-flow` and `refactor-flow` dispatch the `flow-design` agent at `design`.
- Only `feature-flow` and `bugfix-flow` have a `specs` artifact. The others archive without
  touching the main specs.
- `spike-flow` runs its experiments at `apply`, tracked in `question.md`, and writes
  `findings.md` afterwards. The archive warning counts tracked checkboxes, not files, so its
  last box is ticked only once `findings.md` exists.

**Escape hatches** live in the change's `.openspec.yaml`. The CLI reads two:

- `skip_specs: true`, for a `bugfix-flow` change whose spec already covered the case.
- `retire_capabilities: true`, when a change removes a capability's last requirement.

A waived interview has no key. A one-line `grill.md` holding the reason and the date unblocks
the graph.

## What is `ready`, and what is only `done`

The dependency graph is each artifact's `requires`, not the arrows above. It forks only in
`feature-flow`: `design` requires `proposal` and `specs`, and `tasks` requires `specs` and
`design`.

Status is file existence. An artifact can read `done` while its dependencies were never
written, so build the required set by walking `requires` transitively.

## Driving a chain

- **`/openspec-continue-change <change>`, once per artifact, with the name every time.** Both
  `continue` and `apply` infer the change from the conversation when the name is omitted.
  `continue` also resumes a change in a new session, because it reads the filesystem and not
  the history.
- **Keep the planning artifacts in one unbroken window.** At a phase boundary, prefer
  continuing, then `/clear`, `/handoff`, a subagent, and `/compact` last.
- **`tasks.md`'s Session line decides whether to clear before implementing.** Single-session
  apply continues in the planning window. Multi-session runs each slice in a fresh session:
  `/clear`, then `/model` or `/effort`, then `/openspec-apply-change <change>`. Clear first,
  because a switch made inside a full window drags that window along. Nothing is lost:
  status is file existence.
- **Planning files may live in another repository.** In a store, `tasks.md` and the rest
  are committed there and the code here. Write them at the absolute paths the CLI returns:
  creating `openspec/changes/` beside a `store:` line silently turns the store off. When a
  change spans repositories, each slice names its one repository in brackets, and the Base
  line holds a commit for each.
- **Archiving non-interactively** needs the change name and `--yes`, or it exits 1.

Sources: the seven `schema.yaml` files under `payload/openspec/schemas/*/` and
`skills/configuring-openspec/references/`.
