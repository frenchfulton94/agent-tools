---
name: feature-sliced-design
description: 'Structures SvelteKit + TypeScript projects with Feature-Sliced Design (FSD) v2.1, with layers under src/lib and thin src/routes. Use in an FSD project, or when adopting FSD, to decide where code, types, or static assets belong; whether to create, keep, or remove an entity, feature, or slice group; how slices may import from each other, including public APIs (index.ts, index.server.ts), cross-imports, and @x; and how routes, load functions, form actions, hooks, auth, API requests, and rune state map onto slices. Also use when migrating to FSD from v2.0 or from another structure.'
---

# Feature-Sliced Design (FSD) v2.1 — SvelteKit

The core principle, from [fsd.how](https://fsd.how), is **pages first**: start
simple, extract when needed. Place code in the `pages` layer first. Duplication
across pages is acceptable and does not automatically require extraction. Extract
only when the same code is currently used in multiple places (not
hypothetically), the usages do not always change together, and the boundary has a
focused responsibility.

## Layers

FSD has six layers, highest to lowest:

```text
app/       → App initialization, global styles, hooks implementations
pages/     → Route-level composition, owns its own logic, load/actions
widgets/   → Large composite UI blocks reused across multiple pages
features/  → Reusable user interactions (only when used in 2+ places)
entities/  → Reusable business domain models (only when used in 2+ places)
shared/    → Infrastructure with no business logic (UI kit, utils, API client, db)
```

**Not all layers are required.** Most projects can start with only `shared/`,
`pages/`, and `app/`. Add `widgets/`, `features/`, `entities/` only when they
provide clear value. Do not create empty layer folders "just in case."

The `processes/` layer is **deprecated** in v2.1.

App and Shared have no slices: they are organized directly by segments, which may
import from each other. Pages, Widgets, Features, and Entities hold slices first,
then segments inside each slice.

### SvelteKit project layout

FSD is adapted to standard SvelteKit conventions. Where FSD and SvelteKit
best practices conflict, SvelteKit wins:

- **FSD layers live under `src/lib/`**:
  `src/lib/{app,pages,widgets,features,entities,shared}`. `src/lib/`
  contains only these layer directories.
- **`src/routes/` stays a standard SvelteKit route tree and remains thin.**
  A `+page.svelte` renders the page component from `$lib/pages/<slice>`;
  `+page.server.ts` / `+layout.server.ts` re-export `load` and `actions`
  from the slice's `index.server.ts`. No business logic in `src/routes/`.
- **Server-only modules use the `.server.ts` filename suffix** (enforced by
  SvelteKit), not a `server/` directory and not `$lib/server/`.
- **A slice with server-only exports gets a second public API file,
  `index.server.ts`**, next to its `index.ts`.
- **Imports use the built-in `$lib` alias**: `$lib/<layer>/<slice>`. Do not add
  per-layer aliases (`@/pages`), which duplicate it. An alias needed outside
  `src/lib` goes in `svelte.config.js` under `kit.alias`.

## Placing new code

Take the first step that fits. When in doubt, keep the code in `pages/`.

**Step 1: Where is this code used?**

- Used in only one page → keep it in that `pages/` slice.
- Used in 2+ pages but duplication is manageable → keeping separate copies
  in each page is also valid.

**Step 2: Is it reusable infrastructure with no business logic?**

- UI components → `shared/ui/`
- Utility functions → `shared/lib/`
- API client, route constants → `shared/api/` or `shared/config/`
- Auth instance, session utilities → `shared/auth/`. Login DTOs go there or in
  `shared/api/`; auth data alone does not justify a `user` entity.
- Database client and schema → `shared/db/` (`.server.ts` modules)
- CRUD operations → `shared/api/`. CRUD is infrastructure, not an entity.

**Step 3: Is it a complete user action currently used in multiple places,
with stable boundaries?**

- Yes → `features/`
- Uncertain, single use, or speculative reuse → keep in the page.

**Step 4: Is it a business domain model currently used in multiple places,
with stable boundaries?**

- Yes → `entities/`, moving only the shared model. Page-specific `load`, actions,
  and UI stay in the page.
- Uncertain, single use, or speculative reuse → keep in the page. Types in
  `shared/api` plus logic in the slice's `model/` is often enough.

Set the bar high here. Almost every layer can import from `entities`, so a change
there propagates widely.

**Step 5: Is it app-wide configuration?**

- Global styles, hooks implementations, root providers/context → `app/`

Common cases, with paths relative to `src/lib/`:

| Scenario              | Single use                                   | Confirmed multi-use                      |
| --------------------- | -------------------------------------------- | ---------------------------------------- |
| User profile form     | `pages/profile/ui/ProfileForm.svelte`        | `features/profile-form/`                 |
| Product card          | `pages/products/ui/ProductCard.svelte`       | `entities/product/ui/ProductCard.svelte` |
| Product data fetching | `pages/product-detail/api/product.server.ts` | `shared/api/`                            |
| Auth instance/session | `shared/auth/` (always)                      | `shared/auth/` (always)                  |
| Auth login form       | `pages/login/ui/LoginForm.svelte`            | `features/auth/`                         |
| CRUD operations       | `shared/api/` (always)                       | `shared/api/` (always)                   |
| Database queries      | page's `api/*.server.ts`                     | `shared/db/` or `entities/<name>/api/`   |
| Generic Card layout   |                                              | `shared/ui/Card/`                        |
| Modal manager         |                                              | `shared/ui/modal-manager/`               |
| Modal content         | `pages/[page]/ui/SomeModal.svelte`           |                                          |
| Date formatting util  |                                              | `shared/lib/format-date.ts`              |

Keep slices focused. Split a broad one such as `user-management/` into `auth/`,
`profile-edit/`, and `password-reset/`.

## Rules

Break one of these only as an intentional design decision, documented in code (a
comment or ADR).

### Import only from lower layers

A module may only import from layers strictly below it:
`app → pages → widgets → features → entities → shared`. Cross-imports between
slices on the same layer are forbidden, apart from the two last-resort exceptions
under [Resolving cross-imports](#resolving-cross-imports).

```typescript
// ✅ Allowed
import { Button } from '$lib/shared/ui'; // features → shared
import { user } from '$lib/entities/user'; // pages → entities

// ❌ Violation
import { login } from '$lib/features/auth'; // entities → features
import { likePost } from '$lib/features/like-post'; // features → features (exceptions below)
```

Files in `src/routes/` sit above every FSD layer: they may import from any layer
(in practice almost always `$lib/pages/` and `$lib/app/`), and no FSD layer may
import from `src/routes/`.

Entity UI may only be imported from higher layers, never from other entities, so
be cautious about adding it.

### Every slice exports through a public API

External consumers import only from a slice's `index.ts`, never from its internal
files.

```typescript
// ✅ Correct
import { LoginForm } from '$lib/features/auth';

// ❌ Violation: bypasses public API
import LoginForm from '$lib/features/auth/ui/LoginForm.svelte';
```

**Shared layer:** Shared has no slices. Define a separate public API per
segment (`shared/ui/index.ts`, `shared/api/index.ts`, etc.) rather than
one top-level `shared/index.ts`. This keeps imports from Shared
organized by intent.

### Server-only exports go through index.server.ts

A slice normally exposes its public API through a single `index.ts`. When a
slice contains server-only code (database queries, secrets from
`$env/static/private`, `load` functions, form `actions`), place that code in
`.server.ts` modules and export it through a second public API file,
`index.server.ts`:

- `index.ts` — universal exports, importable everywhere. Must never
  re-export from a `.server.ts` module.
- `index.server.ts` — server-only exports, importable only from other
  server modules and `src/routes/*` server files. SvelteKit fails the build
  if a `.server.ts` module leaks into client code.

Consumers import it by full name: `$lib/pages/profile/index.server`.

### Name files by domain, not technical role

Technical-role names like `types.ts`, `utils.ts`, `helpers.ts` mix unrelated
domains in a single file and reduce cohesion.

```text
// ❌ Technical-role naming
model/types.ts             ← Which types? User? Order? Mixed?
model/utils.ts

// ✅ Domain-based naming
model/user.ts              ← User types + related logic
model/order.svelte.ts      ← Order rune state + related logic
api/profile.server.ts      ← Clear purpose, server-only
```

Two suffixes combine with domain names: `.svelte.ts` means the module uses runes,
and `.server.ts` means it is server-only. If a segment has a single domain
concern, the filename may match the slice name (`features/auth/model/auth.ts`).

### Keep business logic out of shared/

Shared contains only infrastructure. It may be application-aware (route
constants, API endpoints, branding assets, common types), but business
calculations, domain rules, and workflows belong in `entities/` or higher:
`calculateUserReputation` goes in `entities/user/lib/`, not `shared/lib/`.

## Segments

Segments group code within a slice, or within App and Shared, by purpose:

- **`ui/`**: Svelte components, styles, display-related code
- **`model/`**: Data models, rune state (`.svelte.ts`), business logic,
  validation
- **`api/`**: Backend integration, `load`/`actions` implementations
  (`.server.ts`), request functions, API-specific types
- **`lib/`**: Internal utility functions for this slice
- **`config/`**: Configuration, feature flags

Static assets sit next to the code that uses them, not in a
top-level `assets/` segment.

## Resolving cross-imports

When two slices on one layer seem to need each other, remove the need first, in
this order. Read `references/cross-import-patterns.md` before applying any of
them.

- **Entities**: merge the boundaries, since the cause is usually entities split
  too finely. `@x` is the last resort, for entities only.
- **Features and widgets**: **A**, merge slices that always change together.
  **B**, push shared domain logic down to `entities/`. **C**, compose both slices
  from the page or app through props, snippets, or context. **D**, the last
  resort, import through the other slice's `index.ts` and never its internals.

`@x` and Strategy D are the only exceptions to the import rule. Document each use
in code.

## Validate

[Steiger](https://github.com/feature-sliced/steiger) is the official FSD
linter. Run it after creating, moving, or extracting a slice. Key rules:

- **`insignificant-slice`**: Suggests merging an entity/feature into its page
  if only one page uses it.
- **`excessive-slicing`**: Suggests merging or grouping when a layer has too
  many slices.

```bash
bun add -D steiger @feature-sliced/steiger-plugin
bunx steiger ./src/lib
```

Point Steiger at `src/lib`, where the FSD layers live, not at `src`.

## References

Read each one only when its situation applies.

- `references/layer-structure.md`: folder trees and code for each layer, custom
  segments, and slice groups. Read when creating, reviewing, or reorganizing
  folders, or grouping related slices under a parent folder.
- `references/sveltekit-integration.md`: how `src/routes/` files, `hooks.server.ts`,
  and `+server.ts` endpoints connect to slices, and where `load`, `actions`, and
  database access go. Read when wiring any of these.
- `references/cross-import-patterns.md`: worked examples of `@x` and Strategies
  A–D. Read when two slices on the same layer need to share something.
- `references/excessive-entities.md`: when to skip or merge entities, and where
  CRUD and auth data belong. Read when deciding whether to create or remove an
  entity.
- `references/asset-handling.md`: placement for images, icons, fonts, PDFs, and
  stylesheets. Read when placing a static asset.
- `references/practical-examples.md`: code for authentication, type definitions,
  API requests, and rune state. Read when implementing one of these.
- `references/migration-guide.md`: steps from FSD v2.0 or a non-FSD codebase, and
  for removing the `processes` layer. Read when migrating.
