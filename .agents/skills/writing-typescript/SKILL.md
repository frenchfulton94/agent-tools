---
name: writing-typescript
description: Chooses TypeScript compiler settings and type-level designs for new code. Use when starting a TypeScript file, package, or project; when writing or reviewing a tsconfig.json, or picking module and target settings for where the code will run; when choosing between interface and type, enum and union, or overloads and a union parameter; and when a config object, route table, or lookup map must be checked against a constraint without losing its specific types. Not for routine authoring of a single function where no config or design decision is at stake.
license: MIT
---

# Writing TypeScript

Sourced from the TypeScript documentation through **TypeScript 6.0** and the 7.0 and 7.1
release announcements. TypeScript 7 is the native compiler that `npm install typescript` now
installs; it keeps 6.0's type checking and defaults. Where the docs disagree, the newest
release notes win, because several tutorial pages still recommend options that 6.0 deprecates.

**Which version to install:** TypeScript 7, except in a Svelte or SvelteKit project. There, use
the latest 6.x (`npm install -D typescript@6`): svelte-check's support for 7 is still
experimental, and a plain `npm install typescript` now brings in 7. Outside Svelte, check any
tool that loads the compiler as a library, because 7 does not have 6.0's programmatic API.
typescript-eslint 8 accepts TypeScript only up to 6.0, so it needs the side-by-side alias in
`references/compiler-options.md` → *TypeScript 7*.

## Start from the prescriptive baseline, not a minimal config

This is the opinionated config that `tsc --init` has written since 5.9. Write it, adjusting the
module settings per environment below:

```json5
{
	compilerOptions: {
		module: 'nodenext',
		target: 'esnext',
		types: [], // add "node", "jest" etc. explicitly

		sourceMap: true,
		declaration: true,
		declarationMap: true,

		noUncheckedIndexedAccess: true, // NOT implied by strict
		exactOptionalPropertyTypes: true, // NOT implied by strict

		strict: true,
		verbatimModuleSyntax: true,
		isolatedModules: true,
		noUncheckedSideEffectImports: true,
		moduleDetection: 'force',
		skipLibCheck: true
	}
}
```

`strict: true` is not the maximum strictness setting. The two flags marked above stay off
without their own line, and so do six more that this baseline leaves out. When the user wants
the strictest checking, choose from the table in `references/compiler-options.md` →
*Strictness flags outside `strict`*.

`"types": []` matters for build speed, not just correctness: the docs report 20–50% build
time improvements from setting it, because the old default enumerated every package in
`node_modules/@types`.

## Module settings depend on the environment

There is no portable module config. Pick by where the code runs:

| Environment                           | `module`   | `moduleResolution`  |
| ------------------------------------- | ---------- | ------------------- |
| Bundler (Vite, webpack, esbuild, tsx) | `esnext`   | `bundler`           |
| Node.js, running tsc output           | `nodenext` | implied by `module` |
| Library published to npm              | `node18`   | implied by `module` |

Do not write `"moduleResolution": "node"`; it encodes Node 10's algorithm. The same goes for
`baseUrl` (fold the prefix into `paths` entries), `target: "es5"`, `outFile`, and
`module: "amd" | "umd" | "systemjs" | "none"`. TypeScript 6.0 deprecates all of them, and 7.0
rejects them with an error that `ignoreDeprecations` cannot silence.

Read `references/compiler-options.md` → *Module recipes by environment* before writing the
config for a bundler project or a library. A library in particular needs the _lowest_ `target`
it supports, and must avoid `bundler` resolution, which accepts extensionless relative imports
that break for consumers running Node.

A single tsconfig describes a single environment. Server, DOM, worker, and test code each
need their own tsconfig connected by project references — not one config with a union of
their settings.

## `satisfies` instead of a type annotation on config objects

Annotating a value with its constraint discards the specific literal types. `satisfies`
checks the constraint and keeps inference:

```ts
// Loses per-key types: palette.green is string | RGB, so .toUpperCase() errors
const palette: Record<Colors, string | RGB> = { red: [255, 0, 0], green: '#00ff00' };

// Checks keys and values, keeps green as string
const palette = { red: [255, 0, 0], green: '#00ff00' } satisfies Record<Colors, string | RGB>;
```

Reach for `satisfies` whenever the value is a literal you also want to read back precisely:
config objects, route tables, lookup maps, const-like exports.

## Designing the API surface

Four rules that contradict common defaults:

- **Order overloads specific-to-general.** TypeScript picks the _first_ matching overload, so
  a general signature placed first permanently hides the specific ones below it.
- **Prefer a union parameter over overloads that differ in one argument position.** Callers
  passing a `string | number` through cannot satisfy any single overload, but can satisfy the
  union.
- **Prefer optional parameters over overloads that differ only in trailing arguments** — but
  only when the return type is identical.
- **Type ignored callback returns as `void`, never `any`.** `void` stops callers from
  consuming a value that isn't meant to exist; `any` lets the mistake through silently.

Read `references/api-design.md` when writing a `.d.ts`, a public API, or any signature with
overloads or callbacks — it has the worked failure cases for each rule above.

## Make unions exhaustive at compile time

Discriminated union plus a `never` assignment in the default branch turns "someone added a
variant and forgot a case" into a compile error:

```ts
function area(shape: Shape) {
	switch (shape.kind) {
		case 'circle':
			return Math.PI * shape.radius ** 2;
		case 'square':
			return shape.sideLength ** 2;
		default:
			const _exhaustive: never = shape;
			return _exhaustive;
	}
}
```

Prefer this over an optional-property object with a `kind` field — optional properties don't
narrow, so every access needs a non-null assertion.

## Verify

The work is done when `tsc --noEmit` passes on the code you wrote and no option you used
appears in the deprecation list above. If the project is on TypeScript 5.x, `strict` still
defaults to `false`, so set it explicitly.

When moving an existing config to a newer compiler, or when a default surprises you, read
`references/compiler-options.md`: it lists what 6.0 changed and deprecated with each
replacement, what 7 changed again, and the options that speed up a slow build.
