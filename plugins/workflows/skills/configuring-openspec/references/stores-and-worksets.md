# Stores and Worksets (beta)

A **store** is OpenSpec in a repository of its own, shared by several code repositories. A **workset** is a saved list of folders one machine opens together. Both are beta: names, flags, and file formats can change between releases. Checked against 2.5.0; where this page and the docs disagree, the behavior was observed on that CLI.

Contents:
- [Do you need a store?](#do-you-need-a-store)
- [Three arrangements](#three-arrangements)
- [Create and join a store](#create-and-join-a-store)
- [What is read from where](#what-is-read-from-where)
- [The trap: a stray planning folder](#the-trap-a-stray-planning-folder)
- [With the workflows plugin](#with-the-workflows-plugin)
- [Working in a store](#working-in-a-store)
- [Worktrees and parallel agents](#worktrees-and-parallel-agents)
- [Reading another store's specs](#reading-another-stores-specs)
- [Worksets](#worksets)
- [Diagnosing](#diagnosing)

## Do you need a store?

| Situation | Use |
|---|---|
| One repository, or a monorepo | Neither. Keep `openspec/` in the repository |
| One feature regularly spans repositories, and its plan has no single home | A store |
| Several clients (iOS, Android, web) share one expected behavior | A store holding the shared specs |
| You only need to *read* another team's specs | `references:`, with no change to where you plan |
| The plan and code already live together, but the agent must see two folders | A workset, or `/add-dir` in Claude Code. No store needed |

A store costs a second repository to clone, pull, commit, and push. OpenSpec does none of that for you.

## Three arrangements

| Name | In the code repository | A plain command acts on |
|---|---|---|
| repo-local (default) | `openspec/` with `specs/` and `changes/` | The repository |
| store-only | `openspec/config.yaml` with a `store:` line, and no `specs/` or `changes/` | The store |
| store-optional | Its own `openspec/`, plus a registered store | The repository, unless you pass `--store <id>` |

Prefer store-only when one team plans everything in one place. Prefer store-optional when a mostly independent repository occasionally joins shared work.

## Create and join a store

One person, once per team:

```bash
openspec store setup team-plans --path ~/openspec/team-plans   # creates, commits, and registers it
cd ~/openspec/team-plans
git remote add origin <url> && git push -u origin main         # setup never adds a git remote
```

`store setup --remote <url>` only records the URL in `.openspec-store/store.yaml`; you still add the git remote yourself.

Every teammate, once per machine:

```bash
git clone <url> ~/openspec/team-plans
openspec store register ~/openspec/team-plans
```

Then, once in each store-only code repository, commit this as `openspec/config.yaml`:

```yaml
store: team-plans
```

`store setup`, `register`, `unregister`, `remove`, and `config set defaultStore` change the machine, not the project. Give the user the command rather than running it unasked. `store remove` deletes the folder; `unregister` only forgets it.

To move an existing repository into a store: move the contents of its `openspec/specs/` and `openspec/changes/` into the same folders in the store, delete both folders, then add the `store:` line. Custom schemas and config move too, for the reason in the next section.

## What is read from where

With the `store:` line in force, the repository's own config is a pointer and little else:

| Thing | Read from |
|---|---|
| Specs, changes, archive | The store |
| `schema`, `context`, `rules`, `operations`, `references` | The store's `config.yaml`. The same keys here do nothing |
| `lifecycle` | The store's `config.yaml`. A block here is an error in `openspec lifecycle actions`, and its actions never run |
| `presets` | The store's `config.yaml`. A block here stops commands such as `openspec list` with an error |
| Custom schemas (`openspec/schemas/`) | The store. A schema that exists only in the code repository gives "Schema not found" |
| `skillsScope`, `githubCopilot`, and the installed skills | The code repository |

Two commands mislead here, because they look only at the current directory: `openspec schema validate <name>` passes a schema that no change can use, and `openspec templates` cannot find one that every change can. Use `openspec schemas`, which follows the store (and accepts `--store`, though the CLI docs say otherwise).

Commands that take `--store <id>`: `new change`, `status`, `instructions`, `lifecycle actions`, `list`, `show`, `validate`, `archive`, `doctor`, `context`, `schemas`, `view`. Not `init`, `update`, `templates`, or `schema`.

To install OpenSpec's skills in a store-only repository, run `openspec init --scope project --tools claude` at its root. It keeps `config.yaml` unchanged and creates no planning folders.

## The trap: a stray planning folder

**In a store-only repository, creating `openspec/specs/` or `openspec/changes/` turns the store off.** OpenSpec treats either folder as proof that the repository plans for itself, ignores the `store:` line with a warning on stderr, and exits 0. New changes then land in the code repository, and `openspec list` stops showing the team's.

It usually happens when an agent writes a file to `openspec/changes/<name>/...` from memory. Always write to the absolute path the CLI returns: `changeDir` or `resolvedOutputPath` from `openspec instructions --json`. To recover, move anything worth keeping into the store and delete the folder.

## With the workflows plugin

`/workflows:setup` writes only to the repository it runs in, so a store takes two kinds of run:

1. **In the store, once.** Installs the seven flows, `config.yaml`, and the router there. Commit and push.
2. **In each code repository, once.** Installs the design agent, the plugins, and a copy of the router. It leaves `config.yaml` alone, copies no schemas, and checks that the flows resolve from the store without writing to it.

Update in the same order. `/workflows:setup --check` in a code repository names flows that the store lacks, or that differ from the installed plugin's.

A code repository set up before plugin version 0.11.0 may hold a dead copy of the flows. Setup offers to delete the ones it can prove it wrote.

`GLOSSARY.md`, `docs/adr/`, and `CONSTRAINTS.md` stay in the code repository they describe. Behavior shared between repositories belongs in the store's specs.

## Working in a store

The skills work as usual. What changes is around them:

- **Two commits.** The plan is committed in the store and the code in its own repository. A teammate sees a change only after the store is pushed.
- **Name the store after `/clear`.** In a store-optional repository, the agent carries `--store <id>` only while it remembers the store.
- **One change per behavior change**, not per repository. In a change that spans repositories, each slice names the one it is built in, and the repository that provides a contract goes before the one that consumes it.
- **Archive last**, once every repository's part has merged. Archiving moves the shared specs forward for everyone.
- **Pull first.** A stale store checkout shows stale specs, with no warning.

## Worktrees and parallel agents

By default, every worktree of a code repository shares one store checkout, so two agents edit the same planning files on the same branch. Since 2.4, each worktree can have its own:

```yaml
store:
  id: team-plans
  checkout: dedicated     # default: shared
```

Commit that only after everyone is on 2.4 or later and has run `openspec update`; older CLIs do not support the map form. Until a worktree has a checkout, every command there stops with `store_checkout_unbound`, and never falls back to the shared one. The OpenSpec skills set one up on first use. By hand:

```bash
git clone <store-url> openspec/.local/team-plans
openspec store bind openspec/.local/team-plans     # recorded in openspec/.local/, which git ignores
openspec store unbind                              # forgets the binding, deletes nothing
```

The registered checkout itself cannot be bound. **Before removing a worktree, push its store checkout**: one kept under `openspec/.local/` is deleted with it.

## Reading another store's specs

```yaml
references:
  - team-plans
  - { id: design-system, remote: "git@github.com:acme/design-system.git" }
```

References add an index of that store's specs (id, summary, fetch command) to artifact instructions. They never change where a command acts, and they are read from the registered checkout, even in a project that uses a dedicated one. With `remote`, `openspec doctor` prints a clone-and-register command for a machine that lacks the store. In a store-only repository, put `references:` in the store's config.

## Worksets

A store splits what an agent needs: plans in one folder, code in others. A workset opens them in one window.

```bash
openspec workset create platform --member ~/src/web-app --member ~/openspec/team-plans --tool code
openspec workset open platform
openspec workset list
openspec workset remove platform --yes      # member folders are never touched
```

- **Personal and local.** Saved under `~/.local/share/openspec/worksets/`. Nothing is written to the members, and nothing is shared, so never tell a team to commit one. Each person creates their own.
- **The first `--member` is the primary.** `--member name=path` sets a label.
- **It does not choose the root.** Which `openspec/` a command uses still follows the current directory and the `store:` line.
- **`open` has no `--json`** and needs a saved tool or `--tool` outside an interactive terminal.

**Claude Code and Codex cannot open a workset.** OpenSpec has disabled both openers for now; `--tool claude` exits with an error pointing at VS Code and Cursor. Config overrides do not re-enable them. In Claude Code, either run `claude` inside the editor window the workset opened, or attach the folders yourself:

```bash
cd ~/src/web-app && claude --add-dir ~/openspec/team-plans ~/src/api-server
```

`/add-dir <path>` does the same in a running session. Start in the code repository, so that its `CLAUDE.md`, agents, and plugins load.

Other editors are added under `openers` in the machine config (`openspec config edit`); each needs `"style": "workspace-file"`. For a workspace file without a saved workset, `openspec context --code-workspace <path>` writes one holding the root and its referenced stores.

## Diagnosing

```bash
openspec context --json      # root.path and root.source: store, declared, global_default, nearest, implicit
openspec doctor              # root, store metadata, and references, with a fix for each finding
openspec store list          # what this machine has registered
```

| Symptom or code | Cause and fix |
|---|---|
| Changes land in the code repository despite the `store:` line | A stray `openspec/specs/` or `openspec/changes/`. See [the trap](#the-trap-a-stray-planning-folder) |
| "Schema not found" for a schema that is right there | The schema is in the code repository and the root is a store. Install it in the store |
| `context` or `rules` never reach the model | They are in the code repository's config. Move them to the store's |
| `unknown_store` | Not registered on this machine. Clone it, then `openspec store register <path>` |
| `no_root_with_registered_stores` | No `openspec/` here, and OpenSpec will not guess. Add the `store:` line or pass `--store` |
| `store_checkout_unbound` | `checkout: dedicated` with nothing bound in this worktree. Clone the store and `openspec store bind` it |
| `store_bind_registered_checkout` | You tried to bind the shared checkout. Make a separate clone |
| `store_bind_already_bound` | Run `openspec store unbind` first |
| Registering fails because the id is taken | One registered checkout per id. `openspec store unregister <id>` first |
| Work from an unconfigured repository goes to a store | The machine's `defaultStore`. `openspec config unset defaultStore`, or give the repository its own `openspec/` |
