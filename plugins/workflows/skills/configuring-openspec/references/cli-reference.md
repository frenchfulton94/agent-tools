# OpenSpec CLI Reference

The commands that matter for setup, configuration, and driving OpenSpec programmatically. `openspec` runs in a terminal; the `openspec-*` skills (`/openspec-propose` and so on) run in the assistant's chat.

Contents:
- [Setup](#setup)
- [Browsing and validation](#browsing-and-validation)
- [Workflow commands](#workflow-commands)
- [Schema commands](#schema-commands)
- [Archive](#archive)
- [Stores, doctor, context, worksets](#stores-doctor-context-worksets)
- [Lifecycle and presets](#lifecycle-and-presets)
- [JSON output for agents](#json-output-for-agents)
- [Exit codes and environment variables](#exit-codes-and-environment-variables)

## Setup

### openspec init

```
openspec init [path] [options]
```

| Option | Description |
|---|---|
| `--tools <list>` | Non-interactive tool setup: `all`, `none`, or comma-separated ids |
| `--scope <global\|project>` | Where the skills go. Default since 2.1: `global`, for every project on the machine |
| `--language <language>` | Write new artifacts in this language |
| `--force` | Auto-clean legacy files, and discard edits to global skills, without prompting |
| `--profile <core\|custom>` | Override the global profile for this run |
| `--no-animation` | Static welcome screen |
| `--copilot-cloud` / `--no-copilot-cloud` | Opt in/out of GitHub Copilot cloud agent files without prompting |

Creates `openspec/{specs,changes}` and `config.yaml`, then installs the skills once and links them from each selected tool's directory: in `~/.agents/skills/` by default, or in the repository's `.agents/skills/` with `--scope project` (`--tools none` sets up no tool). In a script that commits skills, `--scope project` is not optional. In a repo with a `store:` line it installs the skills and leaves planning alone. Tool ids include `claude`, `cursor`, `codex`, `gemini`, `github-copilot`, `devin` (alias `windsurf`), `roocode`, `agents`, and roughly thirty more; `openspec init --help` prints the live list.

An existing `openspec/` folder is not a problem — init refreshes it and leaves specs and changes alone.

### openspec update

```
openspec update [path] [--force] [--dry-run] [--json]
```

Regenerates skills from the **installed** CLI using the current profile and workflow selection: the project's when it has its own, otherwise the machine-wide ones. `--dry-run` lists what would change without writing (`--json` with it prints the plan, whose `asks` field says whether a real run would prompt). On a project that still has 1.x files it migrates them: new skills in `.agents/skills/`, unedited `/opsx` command files deleted, edited ones kept and reported. Upgrade the package first; otherwise it truthfully reports everything up to date while never writing newer workflows. Recent versions check the registry and offer to run the upgrade for you when npm owns the install.

How "up to date" is decided: skill files carry the generating version and are compared by that stamp, so a hand-edited skill whose version still matches is left alone (`--force` rewrites it). `update` overwrites edits to skills in `.agents/skills/` with no backup, so save any edit you want to keep first. Generated files belong to OpenSpec — keep your own instructions elsewhere.

## Browsing and validation

```bash
openspec list                       # active changes  (--specs for specs, --json)
openspec show <item>                # a change or spec (--type change|spec, --json)
openspec view                       # interactive dashboard (human only)
openspec validate <item>            # one item
openspec validate --all --strict    # everything, stricter, good for CI
openspec validate --archived        # fail if any archived change has unchecked tasks
```

`validate` options also include `--changes`, `--specs`, `--type`, `--json`, `--concurrency <n>` (default 6, or `OPENSPEC_CONCURRENCY`), and `--no-interactive`. It exits 1 when any item fails.

A change with zero spec deltas fails validation unless its `.openspec.yaml` declares `skip_specs: true`.

One message worth recognizing:

```
MODIFIED "<requirement>" omits scenario(s) the current spec still has: "<scenario>"
```

A `MODIFIED` requirement replaces the whole block, so it must carry every surviving scenario. Copy the named scenarios back into the delta from `openspec/specs/<capability-path>/spec.md`.

## Workflow commands

```bash
openspec new change <name> [--description <text>] [--goal <text>] [--schema <name> | --preset <name>] [--store <id>] [--json]
openspec status  [--change <id>] [--schema <name>] [--json]
openspec instructions [artifact|create|apply|archive] --change <id> [--schema <name>] [--json]
openspec templates [--schema <name>] [--json]
openspec schemas [--json] [--store <id>]
```

Change names must be lowercase kebab-case — letters, digits, single hyphens. No spaces, underscores, uppercase, doubled hyphens, or leading/trailing hyphens. A leading number is allowed, so `100-add-feature` works for ordering.

`openspec status` text output:

```
Change: add-dark-mode
Schema: spec-driven
Progress: 2/4 artifacts complete

[x] proposal
[x] specs
[ ] design
[-] tasks (blocked by: design)
```

A change declaring `skip_specs: true` renders `[~] specs (skipped: change declares skip_specs)` and excludes it from the count.

`openspec instructions` returns the template, project context, dependency content, and per-artifact rules — the payload the assistant works from. `instructions apply` adds task state and context files; `instructions archive` is a read-only fetch of `context` and `operationGuidance`, and `instructions create` fetches what applies before a change exists (it needs no `--change`). For an artifact skipped via `skip_specs`, the output is a warning with `skipped`/`warning` fields and the artifact must not be created.

## Schema commands

```bash
openspec schema fork <source> [name] [--force] [--json]
openspec schema init <name> [--description <text>] [--artifacts <list>] [--default] [--force] [--json]
openspec schema validate [name] [--verbose] [--json]
openspec schema which [name] [--all] [--json]
```

`schema init --artifacts` accepts only `proposal`, `specs`, `design`, `tasks`. For anything else, fork and hand-edit. Every schema command prints an experimental-status note to stderr. They look only at the current directory, never at a store.

## Archive

```
openspec archive [change-name] [options]
```

| Option | Description |
|---|---|
| `-y, --yes` | Skip confirmations. Required whenever nothing can answer them |
| `--skip-specs` | Skip spec updates for this run only |
| `--no-validate` | Skip validation (requires confirmation; also disables capability retirement) |

Its spec merging is in maintenance mode since 2.3: bugs are fixed, nothing is added. The `openspec-archive-change` skill can reconcile spec changes that this command rejects, so prefer it outside scripts.

What it does, in order: validates the change; prompts for confirmation; claims the archive destination before touching any main spec; validates and merges active delta specs into `openspec/specs/`; moves the change folder to `openspec/changes/archive/YYYY-MM-DD-<name>/`; restores specs and leaves the change at its active path if a mutation or the final move fails.

A capability whose last requirement the change removes is retired and its spec file deleted — but only when `.openspec.yaml` declares `retire_capabilities: true`.

**Non-interactive runs:** an agent, a CI job, or any shell with stdin closed cannot answer the confirmation, so archive stops before touching anything and exits 1, naming the command to rerun. Pass the change name and `--yes` up front, carrying any other flags you were already using — `--skip-specs` and `--no-validate` change behavior, so a bare `--yes` rerun is not the same command.

A change that permanently has no deltas should declare `skip_specs: true` rather than pass `--skip-specs` every time; it then archives with no flag at all.

## Stores, doctor, context, worksets

Beta surface — names, flags, and JSON shapes may change between releases. Relevant only when planning spans repos or teams. `stores-and-worksets.md` explains when and how to use these.

```bash
openspec store setup <id> --path <dir> [--remote <url>] [--no-init-git] [--json]
openspec store register <path> [--id <id>] [--yes] [--json]
openspec store unregister <id> [--json]
openspec store bind <path> [--json]          # this worktree's own checkout, for checkout: dedicated
openspec store unbind [--json]
openspec store remove <id> [--yes] [--json]
openspec store list [--json]
openspec store doctor [id] [--json]

openspec doctor  [--store <id>] [--json]     # root + reference health, read-only
openspec context [--store <id>] [--json] [--code-workspace <path> [--force]]

openspec workset create [name] [--member [<label>=]<path>]... [--tool <code|cursor|id>] [--json]
openspec workset list [--json]
openspec workset open <name> [--tool <id>]
openspec workset remove <name> [--yes] [--json]
```

Non-interactive `store setup` must pass both the id and `--path`. `store remove` requires `--yes` for agents and scripts, and refuses a folder without matching store metadata. OpenSpec never clones, pulls, or pushes on its own — sharing a store is ordinary git.

`--store <id>` is accepted by the root-resolving commands (`list`, `show`, `validate`, `status`, `instructions`, `new change`, `archive`, `doctor`, `context`, `schemas`, `view`, `lifecycle actions`). `templates` and the deprecated noun forms are cwd-based and do not take it.

## Lifecycle and presets

```bash
openspec lifecycle actions [--at <hook>] [--json] [--store <id>]   # lists configured actions; runs nothing
openspec preset add <preset...> <repo-or-path>
openspec preset update [repo]
openspec preset extract <preset> <path>
openspec version [--check] [--json]
```

`preset` commands follow a `store:` line and edit the store's config. `config-reference.md` covers what both features do.

## JSON output for agents

Human prose, spinners, and the store banner go to stderr; `--json` puts exactly one JSON document on stdout. Key casing splits by family: store/doctor/context payloads use `snake_case`, workflow payloads (`status`, `instructions`, `new change`, `validate`, `list`) use `camelCase` — except the embedded `root` object, which is always `store_id`. Optional keys are usually omitted rather than null.

Every machine-readable diagnostic shares one envelope:

```json
{ "severity": "error|warning|info", "code": "snake_case_string", "message": "…", "target": "…", "fix": "…" }
```

Diagnostics appear in `status` arrays for health findings, and as a single-element `status` array on command failure. A root-resolution failure in `--json` mode prints the command's null shape plus `status: [diagnostic]` and exits 1.

Useful shapes:

- `status --json` → `changeName`, `schemaName`, `changeRoot`, `artifactPaths` (per id: `outputPath`, `resolvedOutputPath`, `existingOutputPaths`), `applyRequires`, `artifacts[]` with `status` of `done|skipped|ready|blocked` plus `requires` and `missingDeps`, `isPlanningComplete` (`isComplete` is a compatibility alias with the same value).
- `instructions <artifact> --json` → `template`, `instruction`, `context`, `rules`, `references`, `dependencies[]`, `unlocks`, `resolvedOutputPath`, plus `skipped`/`warning` when applicable.
- `instructions apply --json` → `state` (`blocked|ready|all_done`), `changeDir`, `contextFiles`, `trackingFiles` (2.5+: absolute paths of the files holding the tasks), `progress` (`total`, `complete`, `remaining`). The parsed `tasks` list is deprecated and goes in the next major version: read `trackingFiles` and `progress` instead.
- `instructions create|apply|archive --json` → adds `lifecycle` when an action matches, or `lifecycleError` when the block is invalid. Both still exit 0.
- `archive --json` → `archive: { change, archivedAs, path, specsUpdated, totals?, warnings? }`, or `archive: null` with `status` on failure. JSON mode is strictly non-interactive: every prompt point becomes an `archive_*` diagnostic code.
- `schemas --json` → a bare array of `{name, description, artifacts, source}` on success (a deliberate compatibility shape).

## Exit codes and environment variables

| Code | Meaning |
|---|---|
| 0 | Success, including health findings from `doctor`/`context`/`store doctor` |
| 1 | Error: validation failure, unresolved root, missing files |
| 130 | Prompt cancellation in the `store` command group |

| Variable | Effect |
|---|---|
| `OPENSPEC_TELEMETRY=0` | Disables telemetry and the update version check |
| `DO_NOT_TRACK=1` | Same |
| `OPENSPEC_CONCURRENCY` | Default parallelism for bulk validation (6) |
| `OPENSPEC_NO_UPDATE_CHECK` | Skips the newer-CLI check on `openspec update` |
| `OPENSPEC_NO_ANIMATION` | Skips the `init` welcome animation |
| `OPENSPEC_SKILLS_SCOPE` | `global` or `project`: where `init` puts skills in a new project |
| `NO_COLOR` | Disables color |
| `EDITOR` / `VISUAL` | Editor for `openspec config edit` |
| `npm_config_registry` | Registry the update check asks; no `.npmrc` is read |
