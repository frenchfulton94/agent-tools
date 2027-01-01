---
name: setup
description: Sets up, updates, or checks this project's OpenSpec workflow — seven schemas, a router, a design subagent, openspec/config.yaml, the three plugins the flows call, and eleven design skills. Use when a repository first adopts the workflow or takes an update; --check reports drift without writing.
disable-model-invocation: true
license: MIT
---

# Set up the OpenSpec workflow

`$ARGUMENTS` may carry `--check` (report only, writes nothing) or `--dry-run` (writes only
the plan JSON). There is one workflow and no level to choose. If `$ARGUMENTS` names
`standard` or `advanced`, say that those levels were removed in 0.10.0 and that setup now
installs the one workflow, then carry on.

Setup installs OpenSpec's project files, the workflow, the three plugins its flows call,
and the eleven Layers and Brad Frost skills `payload/skills.json` names. It installs
nothing else: no general-purpose plugins, no stack-specific layers.

**Nothing is written before the user approves the plan.** No schemas, no agents, no
config, no settings, no scratch files in the repo. This command replaces a file the user
wrote, in a repository you are a guest in, so that gate is the whole safety model.

**A run writes only to the repository it runs in.** Some repositories plan in an OpenSpec
store, a separate repository that several code repositories share. There, setup is two
kinds of run: one in the store, for the schemas and config, and one in each code
repository, for the agent, plugins, and router. Never write to the store from a code
repository's run, even when the plan says the store lacks something. It is shared, and its
changes need their own approval and their own commit.

Two things stay off the table for the whole run:

- **Do not run `openspec config profile`.** It is machine-global: it changes the profile
  for every project on that machine, not just this one. Where the plan warns that the
  machine profile lacks a workflow the flows use, report the warning with the command
  the user would run, and leave the decision to them.
- **Do not run `openspec store`, `openspec workset`, or `openspec config set defaultStore`.**
  They change this machine's registry, not the project. Where the plan carries a fix that
  uses one, show it and let the user run it.

## 1. Detect

```bash
REPO="$(git rev-parse --show-toplevel)"
node "${CLAUDE_PLUGIN_ROOT}/scripts/detect.mjs" "$REPO"
```

Read the JSON and use it as given — which schemas and agents already exist, which plugins
the settings file has already decided, the machine's OpenSpec profile, whether a previous
run happened and at what level. Do not re-derive any of it by hand, and do not ask the
user about anything already in it.

Capture the two tree hashes now, while nothing has touched them. Verification (section 3,
step 9) needs this before-picture to prove setup left the user's specs and changes alone:

```bash
node -e 'const {join}=require("node:path"),{pathToFileURL}=require("node:url");import(pathToFileURL(process.argv[1]).href).then(({hashTree})=>console.log(JSON.stringify({specs:hashTree(join(process.argv[2],"openspec","specs")),changes:hashTree(join(process.argv[2],"openspec","changes"))})))' \
  "${CLAUDE_PLUGIN_ROOT}/scripts/lib/tree.mjs" "$REPO"
```

`planning.kind` says where OpenSpec keeps this repository's plans:

- `repo` — here. The usual case. `planning.isStore` means this repository is itself a
  store; it is set up like any other, and the plan adds what comes next.
- `store` — in the store at `planning.root`. Section 3 marks the steps to skip.
- `unresolved` — in a store this machine cannot reach. **Stop here.** Show
  `planning.error`'s message and fix, and ask the user to re-run setup once it is resolved.
  With `--check`, print the report as well.

## 2. Build and present the plan

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/detect.mjs" "$REPO" \
  | node "${CLAUDE_PLUGIN_ROOT}/scripts/plan.mjs"
```

`plan.mjs` takes no argument. A non-zero exit with empty stdout is a failure: show its
message and stop rather than proceeding on a guess.

Render the plan for a human — not as raw JSON. Cover the mode (`fresh` or `reconcile`),
every file that would be created or replaced, the `config.yaml`
backup path, which plugins install and which are skipped **with the reason**, which skills
install from which repository and which are skipped because the repository already has one
of that name, the status
line decision, the probe change verification will create and remove, the human steps that
will remain, and every warning.

When the plan's `store` is set, lead with it: this repository plans in that store, so the
plan has no schemas to copy, leaves `config.yaml` alone (`config.action` is `keep`), and
creates no probe. Name every schema in `store.missing`. Until setup has run in the store,
the workflow does not work here, and the user should know that before approving. Report
`store.differs` as drift, without guessing whether the store's copy is older or edited.

Schemas and agents each come in four groups, and the difference is the whole safety
story — say which is which, by name:

- `copy` — not there yet.
- `update` — a previous run of this plugin installed it and nobody has edited it since
  (`.claude/workflows.json` records the hash we wrote). Refreshing these is how a re-run
  takes updates.
- `collide` — the user's own file, or one of ours they have since changed. Never replaced
  unless they approve that specific name. Ask about each one individually; "approve all"
  is not an answer to this question.
- `retire` — names this plugin used to ship and no longer does, from `retired.json`: the
  old bridge schema, and every schema and agent of the `standard` and `advanced` levels
  removed in 0.10.0. `retire.*.retire` lists the ones safe to delete: recorded as ours,
  unedited, and used by no open change. `retire.*.keep` lists the rest, each with its
  reason. Name both. A repository that was set up at a removed level also gets a warning
  saying so; lead the retire section with it, and make clear that declining every
  deletion is a complete answer — those schemas keep working, they just stop updating.
  In a repository that plans in a store, the seven flows can appear here too: a release
  before 0.11.0 copied them where OpenSpec never reads them. Those copies do nothing.

A warning that `.claude/settings.json` could not be read invalidates the plugin and
status-line sections of the plan you are showing. Lead with it, and say plainly that the
choices in that file cannot be honoured until they fix it.

Then branch on the flags:

- `--check` — print the report and stop.
- `--dry-run` — write the plan JSON to `.claude/workflows-plan.json`, report where it
  went, and stop. That file is the only thing `--dry-run` writes.
- otherwise — ask the user to approve. Anything short of approval stops the run.

Save the approved plan JSON outside the repo (`"${TMPDIR:-/tmp}/workflows-plan.json"`)
and apply that exact plan. Re-running `plan.mjs` partway through apply replans against a
half-applied repo and would hand the user something they never approved.

## 3. Apply, in this order

**When the plan's `store` is set**, skip steps 1, 2, and 4, but still offer the retired
schemas in step 3. Run the rest as written. **Never create
`openspec/specs/` or `openspec/changes/` in that repository**, even empty: OpenSpec would
stop using the store, with no error.

Prefix every `openspec` command you run with `OPENSPEC_TELEMETRY=0 DO_NOT_TRACK=1`. Without
both, each one POSTs to a third-party endpoint, and the README promises the user that none
does.

1. **`openspec init`, only if `openspec/` is absent.** Never over an existing directory:
   `init` has a legacy-cleanup path, and `--force` approves it non-interactively. The
   plan's `openspecInit` already answers this — follow it.

   ```bash
   OPENSPEC_TELEMETRY=0 DO_NOT_TRACK=1 openspec init --scope project --tools claude
   ```

   Neither flag is optional. `--scope project` puts OpenSpec's skills in this repository
   (`.agents/skills/`, linked from `.claude/skills/`), where they are committed and
   travel with it. Without it, OpenSpec 2.x installs them into `~/.agents/skills` and
   `~/.claude/skills` for every project on the machine — a machine-wide write from a
   project command, which is the thing this skill does not do. `--tools claude`: on a
   repo with no `.claude/` directory yet, bare `openspec init` exits with
   `No tools detected and no --tools flag provided` — and this is the first write of the
   run on the fresh-repo path.

   Where the plan warns that this machine has a default store, get an explicit answer
   before running this: `init` ends that arrangement for this repository.

   `init` also writes a default `openspec/config.yaml`. The plan was built before it
   existed, so it says `create`; treat step 4 as a replace and back that file up like any
   other.
2. **Schemas.** Copy `${CLAUDE_PLUGIN_ROOT}/payload/openspec/schemas/` into
   `openspec/schemas/` with `copyAdditive` from
   `${CLAUDE_PLUGIN_ROOT}/scripts/lib/tree.mjs`. `overwrite` is `plan.schemas.update` —
   the ones a previous run of this plugin installed and nobody has edited since, which is
   how a re-run takes updates — plus any name from `plan.schemas.collide` the user
   approved individually. Never a name they did not approve.

   ```bash
   node -e 'const {pathToFileURL}=require("node:url");import(pathToFileURL(process.argv[1]).href).then(({copyAdditive})=>{require("node:fs").mkdirSync(process.argv[3],{recursive:true});console.log(JSON.stringify(copyAdditive(process.argv[2],process.argv[3],{overwrite:JSON.parse(process.argv[4])}),null,2))})' \
     "${CLAUDE_PLUGIN_ROOT}/scripts/lib/tree.mjs" \
     "${CLAUDE_PLUGIN_ROOT}/payload/openspec/schemas" "$REPO/openspec/schemas" "$OVERWRITE_SCHEMAS"
   ```

   Then validate each schema copied or updated, and report each result:

   ```bash
   OPENSPEC_TELEMETRY=0 DO_NOT_TRACK=1 openspec schema validate "$NAME"
   ```
3. **Agents.** Same copy, same rule — `copyAdditive`, never `cp -R`. A subagent the user
   has customised is theirs: `plan.agents.collide` is reported, not replaced, and
   `overwrite` is `plan.agents.update` plus anything they approved by name.

   ```bash
   node -e 'const {pathToFileURL}=require("node:url");import(pathToFileURL(process.argv[1]).href).then(({copyAdditive})=>{require("node:fs").mkdirSync(process.argv[3],{recursive:true});console.log(JSON.stringify(copyAdditive(process.argv[2],process.argv[3],{overwrite:JSON.parse(process.argv[4])}),null,2))})' \
     "${CLAUDE_PLUGIN_ROOT}/scripts/lib/tree.mjs" \
     "${CLAUDE_PLUGIN_ROOT}/payload/agents" "$REPO/.claude/agents" "$OVERWRITE_AGENTS"
   ```

   **Then retired names, schemas first.** Leave every `plan.retire.*.keep` entry alone and
   report its reason. Ask about each name in `plan.retire.schemas.retire` individually,
   and delete only the ones the user approves:

   ```bash
   rm -r "$REPO/openspec/schemas/${NAME:?}"     # an approved retired schema
   ```

   Then the agents. If any retired schema stays, whether the user declined it or it is in
   `plan.retire.schemas.keep`, do not offer the retired agents: the old schemas dispatch
   them. Keep every retired agent and tell the user why. Otherwise ask about each name in
   `plan.retire.agents.retire` individually, and delete only the ones the user approves:

   ```bash
   rm "$REPO/.claude/agents/${NAME:?}"          # an approved retired agent file
   ```

   Step 8 drops the deleted names from the record by itself.
4. **`openspec/config.yaml`.** The one destructive step: it replaces a file the user wrote.
   Read `references/rewriting-config.md` in full first, then follow it. Where it says
   `<plugin-root>`, use `${CLAUDE_PLUGIN_ROOT}`. Done when the backup
   exists, the user has agreed the diff, and the new file is written.
5. **Router and CLAUDE.md.** Install the router at `openspec/ROUTING.md`: copy
   `${CLAUDE_PLUGIN_ROOT}/payload/openspec/ROUTING.md` when the file is absent; when it
   exists and differs, show the diff and replace it only if the user approves. A repository
   that plans in a store gets its own copy, because its agents read the router by a
   relative path. Then make
   sure memory loads the router: when `CLAUDE.md` (or `AGENTS.md`, if that is what the
   repository uses) has no line naming `openspec/ROUTING.md`, show the user this one line
   and add it only if they approve, creating the file when there is none:

   ```
   Before creating an OpenSpec change, read openspec/ROUTING.md and name the schema it picks.
   ```

   Add nothing else to that file. The router only works from somewhere memory reliably
   loads it.
6. **Plugins.**

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/install-plugins.mjs" < "$PLAN"
   ```

   This installs at project scope and records anything a managed marketplace blocks
   instead of failing the run — read its `installed` / `blocked` / `skipped` output and
   carry it into the report.
7. **Skills.** Layers and Brad Frost's skills are plain skill repositories, not plugins,
   so this step uses the `skills` installer through `npx`:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/install-skills.mjs" "$REPO" < "$PLAN"
   ```

   It runs one `skills add` for each repository in `plan.skills.install`, naming each
   skill, at project scope and with telemetry off. The skills land in `.claude/skills/`
   and `skills-lock.json` records where each came from; the user commits both. Never add
   `-g`: that installs into the home directory for every project. Read its `installed` /
   `blocked` / `skipped` output and carry it into the report. A blocked repository does
   not stop the run.
8. **Record the run.** This writes `.claude/workflows.json`: this plugin's
   version, the date, and the hash of every schema and agent **this run owns**. It reads
   the approved plan on stdin and derives that set itself — `copy` plus `update`, for
   schemas and agents alike — so a mistyped list cannot make a file ours that the plan
   never said was:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/record.mjs" "$REPO" $APPROVED_COLLISIONS < "$PLAN"
   ```

   `$APPROVED_COLLISIONS` is optional and unquoted: zero or more plain, space-separated
   names the user approved replacing at the gate — the only thing here the plan cannot
   tell us, because approval happens after it is built. Each is honoured only if it
   actually appears in `plan.schemas.collide` or `plan.agents.collide`; anything else is
   reported as `ignored` and recorded for nothing. Pass no names when the user approved
   none. Never pass a name they declined: that would make their file ours, and the next
   run would replace it with no gate and no mention.

   The record merges into whatever is already there rather than replacing it, so the
   files a removed level installed stay recorded as ours. That record is what lets a
   later run offer them for retirement instead of mistaking them for the user's own.

   Retired names step 3 deleted leave the record; a retired name the user kept is still
   on disk, so it stays recorded as ours.

   This runs **before** verification, deliberately. Verification exits non-zero on a
   failed check, and a legitimately blocked plugin is one — so with the order reversed, a
   managed-marketplace repo would apply the whole payload and then never record it, and
   every file this run wrote would come back next time as the user's. The record states
   what we wrote; that is true whether or not the config reaches the model.
9. **Verify**, with the hashes from section 1 — file presence proves nothing here, because
   OpenSpec drops fields that fail validation and warns only to stderr:

   ```bash
   node -e 'const {pathToFileURL}=require("node:url");import(pathToFileURL(process.argv[1]).href).then(({verify})=>{const r=verify(process.argv[2],{before:JSON.parse(process.argv[3]),expectRules:JSON.parse(process.argv[4]),expectPlugins:JSON.parse(process.argv[5]),expectSkills:JSON.parse(process.argv[6])});console.log(JSON.stringify(r,null,2));process.exit(r.ok?0:1)})' \
     "${CLAUDE_PLUGIN_ROOT}/scripts/verify.mjs" "$REPO" "$BEFORE_HASHES" "$EXPECT_RULES" "$EXPECT_PLUGINS" "$EXPECT_SKILLS"
   ```

   `$BEFORE_HASHES` is section 1's hash JSON verbatim, `$EXPECT_RULES` a JSON array of rule
   strings you actually wrote into `config.yaml`, and `$EXPECT_PLUGINS` the plan's
   `plugins.install` array — what the plan said would be installed, **not** what
   `install-plugins.mjs` reported installing. Feeding it the report would make the check
   assert that what install said it installed is installed, which cannot fail for the case
   it exists to catch: a plugin a managed marketplace blocked never enters that list. A
   blocked plugin failing this check is the correct outcome, and a failing check is a
   result to report, not an obstacle to route around. `$EXPECT_SKILLS` follows the same
   rule: a JSON array of every skill name in the plan's `skills.install`, flattened across
   repositories, never the names the installer reported.

   Pass `[]` for `$EXPECT_RULES` when the plan's `store` is set, since this run wrote no
   config. Verification then only reads the store: it checks that the flows resolve from it
   and that no planning folder appeared here. The flows check fails until setup has run in
   the store. That is the correct result; report it with the step that fixes it.

## 4. Report

State plainly:

- what was created, updated, replaced, backed up, and retired, with paths — and which
  schemas and agents were left alone because they are the user's, naming each;
- each `config.yaml` line dropped as "dropped: shipped by a previous release", verbatim;
- on a repository that was set up at a removed level: which of its schemas and agents
  were retired, which were kept and why, and that the plugins it enabled were left alone;
- which skills installed, which were skipped because the repository already had one of
  that name, and which repository was blocked, with the installer's own last line;
- which plugins installed, which were skipped and why, and which were blocked and why —
  `install-plugins.mjs` reports the CLI's own stderr as the reason, not a guess, so pass it
  through verbatim rather than paraphrasing it into "blocked by managed settings";
  - when a blocked reason contains `Permission denied (publickey)` or `git@github.com`, read
    `references/github-ssh-failure.md` and give the user its fix;
- on a repository that plans in a store: which store, where it is on this machine, and what
  still has to happen there;
- every verification check and its result;
- the human steps that remain, which are the ones no agent can do:
  - `/mattpocock-skills:setup-matt-pocock-skills` — an interview only the user can
    answer; it writes `docs/agents/issue-tracker.md`. Re-running `/workflows:setup`
    afterwards folds that into `context:`.
  - `/impeccable init` on a project with a user interface — an interview that writes
    `PRODUCT.md`. The flows send all surface work through impeccable, and it asks for
    this first. A project with no user interface skips it.
  - `/reload-plugins` to activate newly installed plugins in this session.
  - Commit `.claude/skills/` and `skills-lock.json`, so teammates get the skills by
    pulling.
  - On a project that consumes a design system: `/ds-ai-rails`, when they want agents
    held to it. Optional, and theirs to start.
- the teammate line: "Anyone else cloning this repo should install the `workflows` plugin
  and run `/workflows:setup` — a committed `.claude/settings.json` does not install
  plugins for them." On a repository that plans in a store, add: "Clone the store first and
  register it with `openspec store register <path>`."

Never report a step as succeeded without the command output that shows it.
