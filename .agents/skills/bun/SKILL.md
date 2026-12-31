---
name: bun
description: Runs code, manages dependencies, tests, and bundles with Bun. Use when a project uses Bun (a bun.lock or bunfig.toml, `bun` in its scripts, `bun:test` or `Bun.*` in its code), when the user mentions Bun, or when they want to move a project from npm, yarn, pnpm, Node, or Jest to it. Not for projects that use another package manager or runtime and have not asked to switch.
metadata:
  mintlify-proj: bun
  version: '1.0'
---

# Bun

Bun is a runtime, package manager, test runner, and bundler in one binary. This skill holds the parts that differ from Node, npm, and Jest. For an option or flag that is not here, fetch the docs page: https://bun.com/docs/llms.txt lists every page, and the main ones are [runtime](https://bun.com/docs/runtime), [package manager](https://bun.com/docs/pm/cli/install), [test runner](https://bun.com/docs/test), and [bundler](https://bun.com/docs/bundler).

## Running code

- `bun file.ts` runs TypeScript and JSX directly, without a compile step.
- **`--watch` restarts the process on a change; `--hot` reloads modules in the same process.** `--hot` keeps global state, such as open database connections. When a change needs a clean start, use `--watch`.
- `.env`, `.env.local`, `.env.development`, and `.env.production` load automatically, into both `process.env` and `Bun.env`.
- **Type errors on the `Bun` global**: install `@types/bun` and add `"lib": ["ESNext"]` to the `compilerOptions` in `tsconfig.json`.

## Dependencies

- **Lifecycle scripts are off by default.** Bun does not run a dependency's `postinstall`. Add the packages that need it to `trustedDependencies` in `package.json`.
- **Auto-install can mask missing dependencies.** When `node_modules` doesn't exist, Bun installs packages on the fly. Run `bun install` explicitly in CI so a missing dependency fails early.
- **Commit `bun.lock`, and use `bun ci` in CI.** `bun ci` is the same as `bun install --frozen-lockfile`. Without the lockfile, CI may resolve different versions.
- **The lockfile format changed in v1.2**, from the binary `bun.lockb` to the text `bun.lock`. Migrate with `bun install --save-text-lockfile --frozen-lockfile --lockfile-only`.
- **Peer dependencies are installed by default.** `--omit peer` turns that off.

## Tests

- `bun test` always starts Bun's own runner. When `package.json` names another one, such as Vitest, use `bun run test`.
- Test files import from `bun:test`. Only `*.test.ts`, `*.spec.ts`, `*_test.ts`, and `*_spec.ts` are discovered, and files in `node_modules` are skipped.
- `--test-name-pattern <pattern>` filters by name, and `--coverage` reports coverage.

## Bundling

`bun build ./src/index.ts --outdir ./dist` takes `--target`, `--minify`, `--sourcemap linked`, and `--watch`. The JavaScript API is `await Bun.build({ entrypoints: ['./src/index.ts'], outdir: './dist' })`.

| Target    | Use case                                                     |
| --------- | ------------------------------------------------------------ |
| `browser` | Client-side code; prioritizes `"browser"` export condition   |
| `bun`     | Server code; adds `// @bun` pragma; use for full-stack apps  |
| `node`    | Node.js compatibility; prioritizes `"node"` export condition |

- **Node APIs are not polyfilled for the browser.** `fs` and the like won't work under `--target browser`. Use `--target node` for Node code.
- **Environment variables are not injected into bundles by default.** Use `--env inline`, or `--env PREFIX_*` for a subset.

## Configuration

`bunfig.toml` is optional, and lives in the project root or at `~/.bunfig.toml`:

```toml
[install]
dev = true                    # Install devDependencies
optional = true               # Install optionalDependencies
production = false            # Production mode (no devDeps)
linker = "hoisted"           # "hoisted" or "isolated" (pnpm-like)

[test]
root = "."                    # Test directory
coverage = false              # Enable coverage reporting
preload = ["./setup.ts"]      # Scripts to run before tests

[serve]
port = 3000                   # Default port for Bun.serve

[run]
shell = "system"              # "system" or "bun"
silent = false                # Suppress command output
```

## Verification checklist

Before reporting work done:

- [ ] The project's own test script passes
- [ ] The build script passes, if the project has one
- [ ] `bun.lock` is committed when dependencies changed
