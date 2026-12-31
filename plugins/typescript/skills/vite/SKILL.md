---
name: vite
description: Configures, debugs, and upgrades Vite projects. Use when a task touches Vite, even if the user doesn't name it — scaffolding a frontend app, editing vite.config, a failing or slow dev server (port, HMR, API proxy, CORS), path aliases, .env files or an undefined import.meta.env, production builds (chunking, browser targets, library mode, multi-page apps), deploying under a base path, Vite plugins, SSR, or moving between Vite majors.
metadata:
  version: '1.0'
  docs-verified-against: 'vite 8.1.5 (2026)'
---

# Vite

## Step 0: Establish the project's Vite version, then trust live docs over memory

Vite majors ship yearly with real breaking changes, and **Vite 8 replaced Rollup with
Rolldown and esbuild with Oxc**, invalidating a lot of pre-2026 knowledge (including
model training data and old blog posts). So before giving version-specific advice:

1. **On an existing project, run the audit first**: `bun scripts/audit.ts [project-dir]`
   (the script is in this skill's directory; the project defaults to the working
   directory). It is read-only and prints JSON: the installed Vite major and matching docs
   URL, the config file, the framework plugin, the env files, whether `.gitignore` covers
   `*.local`, tsconfig checks (`isolatedModules`, `vite/client` types), and any `VITE_`
   variable whose name looks like a secret. Account for every warning it prints. Without
   Bun, read the major from `devDependencies.vite` in `package.json`.
2. **Match the docs to the major.** Current docs are at `https://vite.dev`; older majors
   keep the same paths on a frozen host, such as `https://v7.vite.dev`.
3. **Fetch the page instead of answering from memory** whenever the question touches
   config option names, defaults, CLI flags, plugin hooks, or anything else that could
   have changed between majors. `references/doc-map.md` maps each topic to its URL,
   including the ones this file leaves out: SSR, the plugin API, backend integration,
   platform deployment guides, and migration steps.

If you can't fetch the web, say so and qualify advice with the version it applies to.

## Setting up a project

- Scaffold: `npm create vite@latest my-app -- --template react-ts` (templates: vanilla,
  vue, react, preact, lit, svelte, solid, qwik — each with a `-ts` variant). Requires
  Node.js 20.19+ or 22.12+. The template sets up the framework plugin.
- `index.html` at the project root is source code and the entry to the module graph, so it
  does not belong in `public/`.
- `vite` serves on port 5173. `vite preview` serves the built `dist/` on 4173; use it to
  verify a production build locally. Neither is a production server.

## Configuration essentials

Read `references/config-recipes.md` before writing any of these: path aliases, a dev proxy,
a multi-page app, library mode, `loadEnv` in the config, chunk splitting (v8 and earlier
forms), or a base path for a subpath deploy. For the full option list and current
defaults, fetch the config pages in `references/doc-map.md`.

- **Conditional config**: export a function receiving `{ command, mode, isSsrBuild }`.
  `command` is `'serve'` in dev and `'build'` for builds. Compare optional flags
  explicitly against `true`/`false` — some tools pass `undefined`.
- **Env vars inside the config file are NOT loaded from `.env` files** — Vite loads
  `.env*` only after the config resolves. If config values must depend on them, call
  `loadEnv(mode, process.cwd(), '')` explicitly. This is a top source of "my env var is
  undefined in vite.config" confusion.

## Environment variables and modes

- Only variables prefixed `VITE_` reach client code, as `import.meta.env.VITE_X`
  (always strings — cast booleans/numbers yourself). Everything else stays server-side
  on purpose. **Never put secrets in `VITE_` vars: they are inlined into the shipped
  bundle at build time.**
- File precedence (highest wins): existing shell env > `.env.[mode].local` >
  `.env.[mode]` > `.env.local` > `.env`. Add `*.local` to `.gitignore`. Env files load
  at server start — restart after edits.
- `mode` ≠ `NODE_ENV`. `vite build` runs in mode `production`; `vite build --mode
staging` loads `.env.staging` but still builds with `NODE_ENV=production` (so
  `import.meta.env.PROD` stays `true`). Use custom modes for per-environment config,
  not to switch dev/prod behavior.
- `import.meta.env.*` is statically replaced at build time — dynamic access like
  `import.meta.env[key]` won't be replaced. In HTML, use `%VITE_X%` syntax.

## TypeScript

- Vite transpiles TS (via Oxc in v8+) but never type-checks. Run `tsc --noEmit` in CI
  and alongside builds; use `vite-plugin-checker` if you want errors in the browser.
- Set `"isolatedModules": true` in tsconfig — per-file transpilers can't handle const
  enums or implicit type-only imports, and this makes TS warn you.
- Add `"types": ["vite/client"]` in tsconfig (or a `vite-env.d.ts` with
  `/// <reference types="vite/client" />`) for asset-import and `import.meta.env` types.
  Augment `ImportMetaEnv` in `vite-env.d.ts` to type your own `VITE_` vars — that file
  must contain no top-level `import` statements or the augmentation silently breaks.
- Vite ignores tsconfig `target`; dev target comes from `oxc.target` (v8) and build
  target from `build.target`.

## Gotchas: Vite 8 vs. what you may "remember"

These defy pre-Vite-8 knowledge. When working on a v8+ project:

- The bundler is **Rolldown**, not Rollup. Use `build.rolldownOptions` —
  `build.rollupOptions` still works but is deprecated. Rolldown option names mostly
  mirror Rollup's, but check https://rolldown.rs/reference/ when unsure.
- JS transforms and minification use **Oxc**, not esbuild. The `esbuild` config option
  is deprecated in favor of `oxc` (e.g. `oxc.jsx`, `oxc.jsxInject`, `oxc.target`).
  esbuild is no longer a Vite dependency; `build.minify: 'esbuild'` requires installing
  it yourself.
- **`manualChunks` is gone/deprecated.** Chunk splitting is configured with
  `build.rolldownOptions.output.codeSplitting` (see the recipe in
  `references/config-recipes.md`).
- CSS is minified by **Lightning CSS** by default (PostCSS still handles processing).
- Dep pre-bundling uses Rolldown too; `optimizeDeps.esbuildOptions` →
  `optimizeDeps.rolldownOptions`.
- Default build targets are Baseline Widely Available browsers (Chrome/Edge ≥111,
  Firefox ≥114, Safari ≥16.4 as of v8). No polyfills are added — only syntax
  transforms. Legacy browsers need `@vitejs/plugin-legacy`.
- CJS `default`-import interop changed in v8 and can break packages that worked before;
  `legacy.inconsistentCjsInterop: true` is the temporary escape hatch.

On v5–v7 projects the old names (`rollupOptions`, `esbuild`, `manualChunks`) are
correct — another reason Step 0 matters.

## Debugging workflow

1. Reproduce with the exact command that failed.
2. Classify: dev-only (pre-bundling, HMR, proxy), build-only (Rolldown, targets,
   chunking), or both (resolution, env, plugins).
3. For dep/pre-bundling weirdness (stale imports, "outdated optimize dep"), delete
   `node_modules/.vite` and restart with `vite --force`.
4. Fetch the Troubleshooting page (see doc-map) before inventing fixes — it covers CJS
   interop errors, `Module externalized for browser compatibility`, file-watch limits,
   and other canonical issues with canonical answers.
5. Useful flags: `vite --debug`, `vite --debug transform` (find slow files),
   `vite --profile` (CPU profile), `vite build --debug`.
6. The fix is done when the command from step 1 succeeds. For a build-only problem, also
   check the result with `vite preview`.

## Performance

- Write explicit import extensions (`./Component.tsx` not `./Component`) and avoid
  barrel `index.ts` re-export files — both multiply resolution/transform work.
- Warm up known-hot files with `server.warmup.clientFiles`.
- Keep `buildStart`/`config` plugin hooks cheap; audit slow community plugins with
  `vite --debug plugin-transform` or `vite-plugin-inspect`.
- Prefer plain modern CSS over Sass/Less when possible.
