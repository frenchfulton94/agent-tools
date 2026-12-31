# Rewriting `openspec/config.yaml`

Step 4 of setup's apply, for a repository that plans in itself. A repository that plans in a
store keeps its config and never gets here. `$REPO` is the repository root from section 1.
`<plugin-root>` is the absolute path step 4 gave you: put it in every command below, because no
environment variable holds it.

Contents:

- [Facts and judgment](#facts-and-judgment)
- [Back up](#back-up)
- [Each key](#each-key)
- [Write it](#write-it)

## Facts and judgment

This is the one file replaced rather than merged. The user's existing file is **input**,
not the base — `<plugin-root>/payload/openspec/config.yaml.example` is the base,
and the old file supplies what is project-specific.

This step splits in two: `config-facts.mjs` supplies the facts below, and you supply the
judgment (what `context:` prose survives, what to fold in, what to prune, how to phrase a
rule). Never derive a fact yourself where a function exists for it — the point of pulling
these out of prose is that a wrong-by-hand union or a colliding backup path is exactly how
a user's own rule or config gets silently discarded.

**Artifact ids.** Get the authoritative union from `artifactIds()` before classifying
anything. Never guess it, and never read it out of schema YAML — the CLI is the only
authority:

```bash
node "<plugin-root>/scripts/config-facts.mjs" "$REPO"
```

This prints `{ "ok", "ids", "error" }` and exits non-zero on failure. **If `ok` is
`false`, stop — do not classify a single rule, and report `error` to the user instead.**
A CLI failure never degrades to an empty or partial union: classifying against one would
silently mark every rule the user wrote as unmatched, discarding it from `rules:`.

On success, `ids` is the union across every schema installed in this repository plus the
built-in `spec-driven` ids (`proposal`, `specs`, `design`, `tasks`). A schema from a removed
level that is still on disk still counts, so its rules carry.

## Back up

Back up the existing file to the plan's `config.backupTo` path before anything else touches
it. If that field is unexpectedly absent even though the file exists, get a fresh,
collision-safe destination from `backupPath(configPath)` rather than inventing a filename by
hand:

```bash
node -e 'const {pathToFileURL}=require("node:url");import(pathToFileURL(process.argv[1]).href).then(({backupPath})=>console.log(backupPath(process.argv[2])))' \
  "<plugin-root>/scripts/config-facts.mjs" "$OLD_CONFIG_PATH"
```

## Each key

- **Every other top-level key** — `skillsScope`, `lifecycle`, `presets`, `references`, `store`, and anything else
  the old file carries besides `schema`, `context`, `rules`, and `operations` — goes
  into the new file verbatim. The example has none of them, and dropping one changes
  where OpenSpec looks for skills or specs without a word. A linked preset also outranks
  `schema:` below as the default for new changes; say so in the diff when there is one.
- `schema:` — the example wins: `feature-flow`. On a repository coming from a removed
  level this changes the default for new changes; say so in the diff.
- `context:` — start from the example, then fold in the project-specific facts from the
  old file. Prefer pointers over copies: an inline list of commands or stack facts is a
  second copy of the repository's manifests that nothing keeps in sync. `context` is injected into every artifact prompt
  and is capped at 50KB — before finalizing the text, check the real byte count rather
  than eyeballing it, since OpenSpec drops the entire field, silently, one byte past the
  cap:

  ```bash
  node -e 'const {pathToFileURL}=require("node:url");import(pathToFileURL(process.argv[1]).href).then(({contextSize})=>console.log(JSON.stringify(contextSize(process.argv[2]))))' \
    "<plugin-root>/scripts/config-facts.mjs" "$CONTEXT_TEXT"
  ```

  Treat `capBytes` as a ceiling to stay far below, not a budget to spend. On a reconcile,
  regenerate the generic half from the example and preserve the project-specific slots.
- **Text the previous release shipped** — parse the old file's `rules:` map and its
  `operations.*.guidance` lists yourself (there is no YAML dependency in this plugin;
  reading and structuring them is judgment work). A file an earlier run wrote still holds
  that release's example text, which reads as the user's own unless it is split out first:
  carried forward, an old rule fires in flows it was never written for. Split both maps
  against `retired.json` before the two steps below touch them:

  ```bash
  node -e 'const fs=require("node:fs"),{pathToFileURL}=require("node:url");import(pathToFileURL(process.argv[1]).href).then(({splitRetiredConfig})=>{const p=process.argv[2],retired=fs.existsSync(p)?JSON.parse(fs.readFileSync(p,"utf8")).config:null;console.log(JSON.stringify(splitRetiredConfig({rules:JSON.parse(process.argv[3]),guidance:JSON.parse(process.argv[4])},retired),null,2))})' \
    "<plugin-root>/scripts/config-facts.mjs" "<plugin-root>/payload/retired.json" "$OLD_RULES_JSON" "$OLD_GUIDANCE_JSON"
  ```

  `$OLD_RULES_JSON` is the old `rules:` map as JSON; `$OLD_GUIDANCE_JSON` maps each
  operation to its `guidance` list, as in `{"apply":["…"]}`, or is `{}`. A line is dropped
  only on an exact match with text a previous release's example shipped. Only the two
  `kept` maps go on. Name every `dropped` line, verbatim, in the diff below and in the
  report as "dropped: shipped by a previous release"; if the user asks to keep one, move
  it back into `kept`.
- `rules:` — classify `rules.kept` from the split above against the ids from the
  artifact-id step — never against "exists in the default schema":

  ```bash
  node -e 'const {pathToFileURL}=require("node:url");import(pathToFileURL(process.argv[1]).href).then(({classifyRules,commentBlock})=>{const {carried,unmatched}=classifyRules(JSON.parse(process.argv[2]),JSON.parse(process.argv[3]));console.log(JSON.stringify({carried,unmatched,commentBlock:commentBlock(unmatched)}))})' \
    "<plugin-root>/scripts/config-facts.mjs" "$USER_RULES_JSON" "$KNOWN_IDS_JSON"
  ```

  `$USER_RULES_JSON` is `rules.kept`, as JSON; `$KNOWN_IDS_JSON` is the
  artifact-id step's `ids` array, verbatim. This is a union across the installed set: a rule
  keyed to `diagnose` is valid because `bugfix-flow` defines it, even though the default
  schema is `feature-flow` — `classifyRules` carries it either way, because membership is
  checked against the whole union, not the default schema.
- **Unmatched ids** — never drop them, and never leave them under `rules:`, where OpenSpec
  warns about them on every command. The call above already rendered the trailing comment
  block via `commentBlock`; write its `commentBlock` string verbatim rather than
  hand-formatting the same shape yourself:

  ```yaml
  # Unmatched rules carried over from your previous config.yaml.
  # No installed schema defines these artifact ids, so they are kept here
  # rather than under `rules:`, where they would warn on every command.
  #   old-artifact-id:
  #     - "…the user's original text, verbatim…"
  ```

- `operations.*.guidance` — append `guidance.kept` after the example's entries, unless
  they contradict each other; say so when they do rather than silently picking one.

## Write it

**Write the `context:` and `rules:` text you author here as prompts, not config values.**
`context` is injected into every artifact request for the life of this project, and each
rule into every matching one. State each thing once, plainly, as an instruction; wording
that is merely acceptable costs tokens on every turn and misfires quietly.

Show the diff — carried over, dropped with the reason, unmatched — and get agreement
before writing the file.

Done when the backup exists, the user has agreed the diff, and every key, rule, and guidance
line of the old file is accounted for in it as carried, dropped, or unmatched.
