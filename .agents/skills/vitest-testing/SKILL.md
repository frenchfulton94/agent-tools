---
name: vitest-testing
description: Writes, runs, debugs, and reviews Vitest tests for JavaScript and TypeScript. Use when the user wants tests written for JS/TS code, or works in a project with vitest in package.json even if they don't name it — fixing failing or flaky tests, mocking a dependency, snapshots, fixtures, coverage, vitest.config or CI setup, or migrating from Jest.
metadata:
  version: '1.0'
  docs-source: https://vitest.dev
---

# Vitest Testing

## Workflow

1. **Inspect the project first.** Check `package.json` for the `vitest` version and test script, and look for `vitest.config.{ts,js}` or a `test` block in `vite.config.*`. The installed major version determines which APIs to use, and v4 changed defaults and recommendations — if unsure how a feature works in that version, fetch the doc page for it (see [Staying current with the docs](#staying-current-with-the-docs)).
2. **Write or fix the tests** following the principles below.
3. **Verify by running them.** Use `npx vitest run` (single pass, no watch — watch mode hangs non-interactive shells). Narrow the run while iterating: `npx vitest run path/to/file.test.ts` or `npx vitest run -t "test name pattern"`.
4. **Iterate until green.** You are done when `npx vitest run` exits 0 for the whole suite and you left no `.only` or `.skip` behind.

If Vitest isn't installed yet: `npm install -D vitest`, add `"test": "vitest"` to package.json scripts. TypeScript works out of the box — no ts-jest, no build step. (With Bun, use `bun run test`, not `bun test`, which runs Bun's own runner.)

## Test fundamentals

Tests live in files matching `**/*.{test,spec}.{ts,js,mjs,cjs,tsx,jsx}` anywhere in the project. Co-locate them next to source (`utils.ts` + `utils.test.ts`) unless the project already uses a `__tests__/` or `test/` directory — follow the existing convention.

- `test` and `it` are identical aliases — match whichever the codebase already uses.
- Import from `'vitest'` unless the project has `globals: true` in its config (check before assuming either way; with globals + TS, `tsconfig.json` needs `"types": ["vitest/globals"]`).
- Use `describe` to group tests per exported function/method. Keep nesting to one or two levels — deep trees are a smell.

### What to test

Test the **contract** — inputs, return values, errors, observable side effects — not internals. Litmus test: _if someone refactored the internals and the output stayed the same, would this test break?_ If yes, it's testing implementation details; rewrite it against behavior.

- One behavior per test. An "and" in the test name means it should be split.
- Names describe behavior, not mechanics: `"returns 0 for an empty cart"`, not `"works correctly"` or `"calls Intl.NumberFormat with correct options"`. Failing test names should read like a spec of what broke.
- After the happy path, cover boundaries and error paths: zero, empty string, limits and limit+1, invalid input, the error message text. Only test edges a real caller could actually hit.
- Keep tests independent: create fresh state inside each test (or in `beforeEach`) so tests pass in any order. Where IDs auto-increment from shared module state, assert relative properties, not absolute values.
- When fixing a bug: write the failing test that reproduces it _first_, then fix the code, then watch it go green. Never "fix" a bug by changing the test to match broken behavior.

### Choosing matchers

Prefer the most precise matcher: `toBeTruthy` where you mean `toBeDefined` hides bugs (`0` and `''` are defined but falsy). The ones most often chosen wrongly:

- `toEqual` ignores `undefined` properties and class types; `toStrictEqual` checks both.
- Floating-point results take `toBeCloseTo`, not `toBe`.
- `expect(() => fn()).toThrow('message')` needs the arrow function, or the error escapes before `expect` can catch it.
- `toContain` compares array items by identity; use `toContainEqual` for objects.
- `expect.soft(...)` checks several independent fields and reports every failure.

## Async tests

- **Always `await` `.resolves` / `.rejects` assertions** — without the `await`, the test can finish before the assertion runs.
- A promise that rejects with no handler fails the whole run ("Unhandled Rejection") even if all assertions passed — this almost always means a missing `await`.
- Assertions inside callbacks/loops can silently never execute; guard with `expect.hasAssertions()` or `expect.assertions(n)` when assertions are conditional.
- Default per-test timeout is 5s; pass a third argument for legitimately slow tests: `test('slow', async () => {...}, 10_000)`.

## Setup, teardown, and fixtures

- `afterEach` runs even when the test fails, so it is the place to guarantee clean state. `beforeAll`/`afterAll` run once per file, not once per run.
- `beforeEach` can return a cleanup function; `onTestFinished(() => ...)` registers cleanup right where a resource is created inside a test.
- For reusable typed setup, prefer **fixtures** via `test.extend` — lazily initialized only when a test destructures them, composable, with built-in cleanup. Fetch `guide/test-context.md` when using these.
- Project-wide setup (custom matchers via `expect.extend`, polyfills) belongs in a file listed under `setupFiles` in the config, not copy-pasted `beforeAll`s.

## Mocking

Rules of thumb (from the official guidance):

- **Mock only what's slow, flaky, or side-effectful**: network, filesystem, DB, time/randomness. Don't mock pure functions or cheap in-memory dependencies — real implementations give more confidence.
- **Never mock the unit under test** — mock its dependencies.
- For HTTP, prefer **Mock Service Worker (msw)** over stubbing `fetch` directly.
- For time, use `vi.useFakeTimers()` / `vi.setSystemTime(date)`, and call `vi.useRealTimers()` after: system time does **not** reset between tests.

**Mock hygiene — the #1 source of flaky suites**: mocks accumulate call history and implementations across tests. Set `mockReset: true` _and_ `restoreMocks: true` in the config (plus `unstubEnvs` and `unstubGlobals` if you stub those) rather than sprinkling cleanup in `afterEach`. Both are needed: since Vitest 4, `restoreMocks` only affects `vi.spyOn` spies, so without `mockReset` a `mockRejectedValue` set in one test leaks into the next.

Read [references/mocking.md](references/mocking.md) before writing or debugging any mock, spy, or fake timer. It has the typed `vi.mock` form, partial module mocks, class, date, global, and env mocks, what each cleanup call resets, and the reasons a mock silently doesn't apply.

## Parameterized tests

Prefer `test.for` (`test.each` exists mainly for Jest compatibility):

```ts
test.for([
	{ input: '25', expected: 25 },
	{ input: '25.9', expected: 25 }
])('parseAge($input) -> $expected', ({ input, expected }) => {
	expect(parseAge(input)).toBe(expected);
});
```

With `test.concurrent`, take `expect` from the test context (second argument) — the global `expect` can't associate snapshots with the right concurrent test.

## Snapshots

Use `toMatchInlineSnapshot()` for small serializable values (self-updating, reviewable in-place) and `toMatchSnapshot()` for larger output. Snapshots complement, not replace, explicit assertions — don't snapshot objects full of volatile data (dates, IDs). Update intentionally with `npx vitest run -u` and review the diff. Details: fetch `guide/snapshot.md`.

## Config, coverage, filtering, CI

Read [references/config-and-ci.md](references/config-and-ci.md) when you need to create or modify `vitest.config.*`, set up coverage (`@vitest/coverage-v8`), configure environments (node vs jsdom/happy-dom), filter/tag tests, or wire Vitest into CI. Don't guess config options — that file plus the live `config.md` doc are the source of truth.

## Gotchas

Environment-specific facts that defy reasonable assumptions. Check them when a failure makes no sense; mock gotchas are in the mocking reference:

- **Vitest transforms TS but does not type-check it.** Run `tsc --noEmit` separately; a passing suite can still have type errors.
- **`tsconfig.json` `baseUrl`/`paths` are ignored by default.** On Vite 8 and later, set `resolve.tsconfigPaths: true`. On older Vite, install `vite-tsconfig-paths` and add it to `plugins`. A manual `test.alias` map with absolute paths works on either.
- **Test files run in parallel in isolated processes** (default pool: `forks`); tests within a file run sequentially. Cross-file shared state (a dev server port, a temp dir) needs `globalSetup`, not `beforeAll`.
- **Segfaults / "Failed to terminate worker"** usually mean a native module or Node `fetch` under `pool: 'threads'` — switch (back) to `pool: 'forks'`.
- **DOM APIs are undefined by default** — the default environment is `node`. Component/DOM tests need `environment: 'jsdom'` (or `happy-dom`), set globally or per-file via `// @vitest-environment jsdom`.

## Staying current with the docs

Prefer the live docs over memory. [references/doc-map.md](references/doc-map.md) maps common tasks to the exact URLs, including the hosts for older majors; page paths in this skill, such as `guide/snapshot.md`, are relative to `https://vitest.dev/`. Fetch the page when:

- the project's Vitest major differs from what you expect, or you are migrating
- you're about to use a config option or API you haven't verified
- the task involves browser mode, type testing, or another advanced API
- an error message doesn't match a known gotcha (fetch `guide/common-errors.md` first)
