---
trigger: model_decision
description: Core Firesio app architecture, inward layer boundaries, vocabulary CHECK recipe, feature growth layout, code caps, and route rules. Load when editing app/, workers/, or tools/.
paths:
  - "app/**/*.ts"
  - "app/**/*.tsx"
  - "workers/**"
  - "tools/**"
---

# Core rules: layers, code craft

One law: **dependencies point inward.** The table is `eslint.boundaries.js`; `tools/architecture/boundaries.test.ts` proves it refuses what it should. A new top-level folder under `app/` fails lint (`no-unknown-files`) until it has a row.

The folders, what each holds, and what each may import: `AGENTS.md`, "Layout". In short, per feature:
`app/core/<feature>/` (types, rules, ports, use cases: pure) -> `app/adapters/<feature>/` (the ports over D1, KV, R2, Shopify, HTTP)
-> `app/wiring/<feature>.ts` (bound for a shop, plus the feature's handlers) -> `app/firesio.server.ts` (the `services` factory, `jobs`, `flows`, `on`, `webhooks`,
`queues`, `cron`) -> `app/routes/app/<feature>/` (thin) with `app/components/<feature>/` and `app/i18n/`; the tables in `app/db/`.

- core takes time, ids, randomness and secrets as arguments: lint bans `Date.now`, `new Date()`, `Math.random`, `crypto.randomUUID` outside tests (the preset's runtime reads them; a Date made from a value, `new Date(ms)`, is fine) and bans `fetch` and React in core.
- A use case of the app's own (in `app/core/<feature>/`) declares a port and is handed an adapter (`app/adapters/<feature>/`) by its wiring; entry points hold no logic and a route never queries a table. The adapters of the shared tables are the preset's. The plan catalogue is the example: `core/plans.ts` declares `PlanCounts` (what its usage meters count) and `app/firesio.server.ts` passes the preset's count, so core never imports the composition file (the import cycle the preset's README calls harmless is refused by the layer table here).
- Dates: every boundary that decides something (a quota's day or month, the end of a cancellation's day) is UTC, with the helpers of `@firesio/app/core` (`startOfUtcDay`, `startOfUtcMonth`, ...). A shop's time zone only formats what a person reads (`Intl`).
- The libraries are packages: import their public entries (`@firesio/app`, `@firesio/app/plans`, `/d1`, `/testing`, ...), never their `src` paths (`drizzle.config.ts` takes the schema paths from `firesioSchemaPaths()`, `@firesio/app/preset/schema`). A rule or a feature that two apps need goes to the library (platform repo), not here.
- **No mutable module state**: an isolate is reused across shops. The preset's caches (`firesio.services`, `firesio.shopify`) are `WeakMap`s keyed by `env`, holding nothing about a shop; the app adds none.
- Dead code is deleted. Tests sit beside their subject (`*.test.ts`); shared helpers in `app/test/`.
- **Caps (lint): a file at most 400 lines, a function at most 40** (blank lines and comments not counted). A `describe` callback is a function: split it.
- No `any`, no `as`, no `@ts-ignore`, no non-null `!`. Narrow with a type guard or a zod parse. If types resist, the design is wrong.
- Unions over booleans and optionals; switch exhaustively. Derive types from the schema or the table.
- Parse every external input (form, webhook body, query, GraphQL response) at the edge; inward, values are valid.
- Event ids, the outbox and the portal: see `AGENTS.md`. A new event type is added to the contract in the platform repo first.

## Value lists shared by core and db (vocabulary recipe)

A value list core and db both need (a status a CHECK constraint holds and the domain decides on) is declared ONCE, in the feature's vocabulary, `app/core/<feature>/vocabulary.ts` (`app/core/vocabulary.ts` for the whole app): `as const` lists and the types read from them, nothing else. It is the one file of core that db may import, and it imports nothing, not even core, and holds no function or class (lint, so no logic and no input reaches a table's DDL through it); core's rules and zod schemas (`z.enum(ORDER_STATUSES)`) import it like any core file. Never a copy in `app/db/` held equal by a test: one list cannot drift. The worked example, proved by `tools/architecture/vocabulary-recipe.test.ts` (the CHECK it writes, in SQLite) and `boundaries.test.ts` (who may import it):

```ts
// app/core/orders/vocabulary.ts
export const ORDER_STATUSES = ["open", "closed"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

// app/db/orders.ts
import { sql } from "drizzle-orm";
import { check, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { ORDER_STATUSES } from "~/core/orders/vocabulary";

export const orders = sqliteTable(
  "orders",
  { id: text().primaryKey(), shop: text().notNull(), status: text({ enum: ORDER_STATUSES }).notNull() },
  // DDL binds nothing, so the values are inlined: the vocabulary's literals, never input.
  (table) => [check("orders_status", sql`${table.status} IN (${sql.raw(ORDER_STATUSES.map((status) => `'${status}'`).join(", "))})`)],
);
```

A value added to the list changes the CHECK, so `npm run db:generate` writes the migration (SQLite rebuilds the table: read the SQL, `.agents/rules/data.md`) and `schema-drift.test.ts` keeps the two in step.

## Growing a feature across layers

A feature grows by the same name in each layer. Example (`orders`): `app/core/orders/` (`vocabulary.ts` the statuses, `order.ts` the type and rules, `ports.ts` with `OrdersRepo`, `close-order.ts` the use case, each with its test); `app/db/orders.ts` (re-exported by `schema.ts`); `app/adapters/orders/d1-orders-repo.ts` (+ `.workerd.test.ts`); `app/wiring/orders.ts` (`ordersFor({ services, shop })` and `ORDERS_WEBHOOKS`); in `app/firesio.server.ts`, `createFiresio<Env>()({ ..., services: ({ services, shop }): AppServices => ({ orders: ordersFor({ services, shop }) }), webhooks: { ...ORDERS_WEBHOOKS } })`; `app/routes/app/orders/list.tsx` (`firesio.loader("orders:view", ({ orders }) => orders.list())`) mounted in `app/routes.ts`; `app/components/orders/OrderTable.tsx`; the words in `app/i18n/orders.ts`. A page that reads one table is the same shape (an adapter and one line of the `services` factory), never a query in the loader. One feature may use another's `core` (one domain); a rule two apps need goes to the package (platform repo), not into a shared folder here.

**Where a folder name a grown app may already have goes:** `domain/`, `lib/`, `schemas/`, `ports/`, a feature folder of pure code: `app/core/<feature>/`; use cases (`services/`, `use-cases/`): `app/core/<feature>/` (handed ports, so pure); `models/`, `repositories/`, `adapters/`, Shopify GraphQL clients, caches, mailers: `app/adapters/<feature>/`; `wiring/`, a composition root, a request context: `app/wiring/` and `app/firesio.server.ts`; `emails/`, `notifications/`, `templates/`: `app/notifications/`; `hooks/`: beside their components; `resources/` routes: under the surface their URL is in; what the package already does (money, plans and billing, members, support, the notify kernel, jobs and flows, the webhook inbox, GDPR, the Admin client, the guard, observability): the package's, configured in `app/firesio.server.ts`, with the app's own rules (a plan rule, a consent rule) as the option or hook the package offers.

## Routes

`app/routes.ts` is explicit config; the file tree mirrors the URL. One folder per surface: `public/`, `app/` (embedded admin), `auth/`, `webhooks/`. The merchant pages of `@firesio/app` are two-line files under `routes/app/` that re-export a library route module (`export { default, loader, action } from "@firesio/app/ui/support/thread"`); the layout's `middleware = [firesio.adminMiddleware]` authenticates, admits the member and hands them their deps. A loader or action of the app's own is `firesio.loader(permission, handler)` / `firesio.action(...)` (the long form: `firesio.from(context)` and `firesio.requirePermission(member, "...")`), and reaches the app's own services from the same bag (the `services` factory). One folder per feature under `routes/app/` (`routes/app/orders/list.tsx`), a resource route (no page) is a `.ts` file. The two refusal pages are opt-in pairs, each an option plus its route added together: `paths.blocked` (`/app/blocked`, `routes/app/blocked.tsx`: a blocked shop is redirected to a page with the team's reason, not a bare 403) and `paths.requestAccess` (`/app/request-access`, `routes/app/request-access.ts`: the kept-out page's "Ask to be let in" mails the owners and admins once a day per person); an option without its route redirects to a page that does not exist. To change a page, extend the library, do not copy it out.
