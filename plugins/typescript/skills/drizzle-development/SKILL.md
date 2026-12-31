---
name: drizzle-development
description: Builds and reviews database code with Drizzle ORM and Drizzle Kit in TypeScript. Use when a project depends on drizzle-orm or drizzle-kit, even if the user only says "my ORM" or "my database schema" — defining schemas or relations, writing queries or raw SQL, choosing or running migrations, configuring drizzle.config.ts, validating or seeding data, or upgrading to Drizzle v1. Not for projects on Prisma, TypeORM, Kysely, or plain SQL.
metadata:
  docs-root: https://orm.drizzle.team
---

# Drizzle ORM Development

Drizzle's API changes significantly at v1.0, so knowledge from older tutorials and training data is often stale. This skill covers the v1 APIs; where it stops, fetch the live docs (see [Live docs](#live-docs)).

**v1 is still a release candidate.** As of December 2026, a plain `drizzle-orm` install gets v0.45, which has no `defineRelations`; v1 needs `drizzle-orm@rc` and `drizzle-kit@rc`. Run `npm view drizzle-orm dist-tags` for the current state. In a new project, tell the user which line you are choosing and why.

## Core workflow for a Drizzle task

1. **Identify the dialect and driver first** (Postgres/MySQL/SQLite/…; node-postgres/Neon/D1/…). Every import path (`drizzle-orm/pg-core` vs `mysql-core` vs `sqlite-core`) and every doc URL depends on it. If it's not stated, check `drizzle.config.ts` (`dialect` field) or package.json before writing code.
2. **Check the Drizzle version** in package.json. v1.x uses `defineRelations` and object-style relational filters; v0.x uses the legacy `relations()` helper and callback-style filters, so on v0 take relations and relational-query syntax from the live docs rather than from this skill. Mixing the two produces confusing type errors. If the project is v0 and the user wants new features, point them to `/docs/upgrade-v1`.
3. **Read the bundled reference that matches the task**, then write the code:
   - [references/schema-and-relations.md](references/schema-and-relations.md) before writing or reviewing any table or relations definition.
   - [references/querying.md](references/querying.md) before writing or reviewing queries: the SQL-like builder, relational queries, the sql`` operator, dynamic filters, and transactions.
   - [references/migrations-and-kit.md](references/migrations-and-kit.md) before setting up config, generating migrations, or advising on push versus generate.
4. **Verify against the gotchas below.** The code is done when you have checked every gotcha that applies to it.

## Gotchas

Most of these mistakes type-check quietly and fail only at runtime:

- **Inside relational queries (`db.query...`), column references in `orderBy`, `where.RAW`, `extras`, and subqueries inside extras must go through the callback parameter, not the imported table object.** `orderBy: (t, { desc }) => desc(t.id)` is correct; `orderBy: desc(posts.id)` generates wrong SQL in nested or self-referential queries because the callback exposes the aliased table for the current scope.
- **Drizzle uses the TypeScript key as the database column name by default.** `firstName: varchar()` creates a column literally named `firstName`. Either pass an explicit name (`varchar('first_name')`) or use the `snakeCase` builder (`snakeCase.table(...)` from the dialect core package) so `firstName` maps to `first_name`. Decide this at project start — changing later means a rename migration.
- **Every schema model must be `export`ed**, or drizzle-kit silently won't see it and migrations will try to drop the "missing" table.
- **Table-level extras (indexes, composite PKs, checks) use the array form**: `(table) => [uniqueIndex('email_idx').on(table.email)]`. The old object-return form is deprecated.
- **``sql`...` `` parameterizes interpolations automatically; `sql.raw()` does not.** Never pass user input through `sql.raw()` — that's a SQL injection. Use `sql.raw()` only for trusted, static fragments (keywords, identifiers you generated).
- **`sql<T>` is a compile-time type hint only — no runtime conversion.** For runtime mapping (e.g., `count(*)` arriving as a string from pg), use `.mapWith(Number)` or `.mapWith(column)`.
- **`extras` in relational queries do not support aggregations.** Use `db.$count(...)` inside extras for counts, or drop to the core `db.select()` builder for other aggregations.
- **`drizzle-kit push` and `generate`/`migrate` are alternative workflows, not stages of one.** Mixing them against the same database causes drift. The migrations reference has the guide for choosing.
- **Self-referencing foreign keys need an explicit return type**: `invitedBy: integer().references((): AnyPgColumn => users.id)` — otherwise TypeScript can't resolve the circular type.
- **For many-to-many, define the junction table in the schema but use `.through()` in `defineRelations`** so queries skip the junction: `r.many.groups({ from: r.users.id.through(r.usersToGroups.userId), to: r.groups.id.through(r.usersToGroups.groupId) })`.

## Professional defaults

When the user hasn't specified otherwise, prefer these (mention alternatives only when relevant):

- Postgres primary keys: `integer().primaryKey().generatedAlwaysAsIdentity()` (the docs' current default, replacing `serial`).
- Timestamps: `timestamp('created_at', { withTimezone: true }).notNull().defaultNow()` on Postgres; share `createdAt/updatedAt/deletedAt` via a spread helper object across tables.
- Schema layout: `src/db/schema.ts` (or a `src/db/schema/` folder — every file must export its models), `relations.ts` beside it, `drizzle.config.ts` at project root with `dialect`, `schema`, `out`, and `dbCredentials.url` from `process.env`.
- Runtime validation of insert/update payloads → `drizzle-zod` (`createInsertSchema`/`createSelectSchema`) or the equivalent for the user's validation library.

## Reviewing existing Drizzle code

When asked to review or debug, check in this order: (1) version/API mismatch (v0 idioms in a v1 project or vice versa), (2) the gotchas list above, (3) missing `.notNull()`/defaults that the application logic assumes, (4) missing indexes on foreign-key and frequently-filtered columns, (5) `sql.raw()` or string concatenation with user input, (6) N+1 patterns that a single relational query would replace.

## Live docs

Fetch the official docs rather than relying on memory when the user reports a type error or "X is not a function" against code that looks correct; when the task involves a specific driver or platform (Neon, Supabase, D1, Turso, Expo, PlanetScale…); when upgrading versions; or when you need an exhaustive option or column-type list.

- The index of all pages is `https://orm.drizzle.team/llms.txt`. Fetch it first when you don't know the page.
- Docs are **dialect-scoped**. Prefer the user's dialect: `https://orm.drizzle.team/docs/<dialect>/<topic>`, where the dialect is `pg`, `mysql`, `sqlite`, `singlestore`, `mssql`, or `cockroach`. The unscoped `/docs/<topic>` pages default to PostgreSQL.

Each bundled reference opens with the pages for its own topic. The rest are here:

| Topic                         | URL                                                                                   |
| ----------------------------- | ------------------------------------------------------------------------------------- |
| v1 upgrade & breaking changes | `/docs/upgrade-v1`, `/docs/v0-v1-changes`, `/docs/relations-v1-v2`                    |
| Caching                       | `/docs/cache`                                                                         |
| Validation integrations       | `/docs/zod`, `/docs/valibot`, `/docs/typebox`, `/docs/arktype`, `/docs/effect-schema` |
| Seeding                       | `/docs/seed-overview`                                                                 |
| Connections per platform      | `/docs/connect-overview` and `/docs/connect-<provider>`                               |
