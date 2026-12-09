---
trigger: model_decision
description: Vitest Node vs workerd/e2e test placement, real local bindings, outbound network block, tenant-isolation tests, and verification checklist. Load when editing *.test.* files, app/test/, or vitest.config.ts.
paths:
  - "**/*.test.{ts,tsx,mjs}"
  - "app/test/**"
  - "vitest.config.ts"
---

# Testing

Use evidence before claiming anything is done, fixed, or passing, and isolate the
root cause before changing code for a bug or test failure.

## Test shape by layer

Pure code is unit-tested exhaustively; anything crossing a boundary gets an integration test against **real local bindings**. A test that touches a binding (or a route, or `firesio.server.ts`) runs in workerd; a pure one runs in Node. WHICH is the file name, never what it imports (`vitest.config.ts`): `*.e2e.test.ts` boots the real Worker, `*.workerd.test.ts` (and any test under `app/routes/` or `workers/`) runs in workerd and imports the code directly, every other `*.test.ts` runs in Node (the config refuses a Node test that imports `cloudflare:*` and says which name to give it).

| Layer | Test shape |
|---|---|
| **core** (`app/core/`, `app/core/<feature>/`) | No I/O: exhaustive unit tests, every branch, every variant, the unknown one; a use case is handed an in-memory port of its own. Code that needs a port is tested with the real services through `firesio.services(env)`: the preset's own tests prove the preset, these tests prove the app's configuration of it (`app/firesio.server.test.ts`). |
| **the app's own tables and queries** (`app/db/`, `app/adapters/<feature>/`) | Integration against real local D1/KV/R2 (an adapter's test is `<name>.workerd.test.ts` beside it). Every query shop-scoped, and **a test proving it cannot read another shop's row is required**. |
| **Webhook and queue consumers** | The consumer, the duplicate-delivery test and the GDPR purge are the preset's (tested in the platform repo). Here: the receiver hands the RAW request to `firesio.webhook(request)` and never the result of `authenticate.webhook` (a failed session refresh would be a 500; `routes/webhooks/receive.test.ts`: a bad signature is a 401 for any topic, a good one for a topic nobody handles is a 200 with nothing queued), `workers/webhooks.e2e.test.ts` runs a signed `app/uninstalled` (a FLOW since 2.0: the consumer starts the instance, so the test waits with `vi.waitFor` for its last event, and uses one webhook id per test because the instance id is the webhook id and the Workflows binding keeps instances between tests) and `shop/redact` from the HTTP request through the real Worker's `fetch` and `queue` to the D1 effect, and a redelivery changes nothing; and a topic of the app's own (a key of the `webhooks` option) has a test of its own with a **duplicate-delivery test proving exactly one effect**. |
| **Cron and the Worker's handlers** | `workers/scheduled.e2e.test.ts` calls the real entry's `scheduled` with each cron `wrangler.jsonc` declares (`DAILY_CRON`, `DRAIN_ONLY_CRON`, `DEVELOPMENT_CRON`, exported by `@firesio/app`; `tools/architecture/wrangler-crons.test.ts` holds `wrangler.jsonc` to them) and asserts what reached `PORTAL_EVENTS` (the one place cron behaviour is tested) that a cron only TRIGGERS (the metrics snapshot is a job on the jobs queue: the test records what the tick sent to `JOBS_QUEUE`, hands it to `deliver(exports.default, "<slug>-jobs", bodies)` and sees the row, and a second delivery runs nothing twice) and what the daily prune job erased (`retention.unassignedConversationDays`: a stale conversation no shop owns goes, a recent one and a shop's stay); a batch for an unknown queue is retried, never acknowledged (`workers/webhooks.e2e.test.ts`). |
| **Public routes and error pages** | `workers/routes.e2e.test.ts`, through `exports.default.fetch`: a malformed `host` on `/auth/*` is a 400, `/?shop=` redirects to `/app`, the support form (decoy field, invalid input is a 400 with the field errors, a body declared over 64 KB is a 413), `/app` with no shop goes to `/`, an unknown address is the root's 404 page, and every response carries the security headers. `workers/support-upload.e2e.test.ts`: the support file staging route answers only behind the /app guard and stages nothing for an unsigned request. `app/routes/app/layout.test.tsx` renders the /app boundary for a blocked shop, a forbidden page and App Bridge's token page, and `app/root.test.tsx` the root's (where an error thrown by the /app MIDDLEWARE lands) for the same three and a 404. |
| **Schema and migrations** | `tools/architecture/schema-drift.test.ts`: every table of every schema file in `drizzle.config.ts` has a `CREATE TABLE` in `drizzle/*.sql`, and no migrated table is undeclared (except the short, named `CONTRACT_PENDING` list: tables 2.0 replaced, dropped by the next release's `*_contract.sql`). `tools/architecture/migration-guard.test.ts`: `checkMigrations` (`@firesio/app/core/testing/migrations`) over `drizzle/`: after the baseline a migration only ADDS. `tools/architecture/migration-rows.test.ts`: the history up to a point, rows as the app wrote them, the rest, and the rows are still there. |
| **Mail** | `app/notifications/notifications.test.tsx`: the real layout, message and catalogue rendered by React Email behind the real kernel (`testNotify` with `reactEmailRenderer()` and `i18nWords`), over a recording sender: the language of the send, the dedupe, the unsubscribe link of a consent mail. A mail's address is on a real-looking domain: the kernel skips `.test` and `example.*` as `reserved_address`. |
| **The catalogue** | `app/i18n/catalogue.test.ts`: `assertCatalogueComplete` (every key in every language, the same placeholders, every plural form). |
| **The AdminApi (what the portal calls)** | `workers/admin-api.e2e.test.ts`: `env.PORTAL_ADMIN_API`, a test-only service binding to this Worker's `AdminApi` entrypoint, called over RPC through the contract's `callCommand` exactly as the portal does (`shops`, `billing`, `support`, plan gifts, `system().health`, `staffTools`: `describe`, `list`, `run` once per `requestId`). |
| **Library pages** (`@firesio/app/ui/*`) | Tested in the library (loaders and actions against the real services). Here: the middleware that wires their deps (`firesio.adminMiddleware`, tested in the preset) and, for a loader of the app's own, its permission. Polaris web components are verified by hand; say so honestly. |
| **Config** | `scripts/wrangler-bindings.test.mjs` (top level equals `env.production`), `scripts/template-manifest.test.mjs`, `scripts/check-placeholders.test.mjs`, `app/core/config.test.ts`, `app/routes.test.ts` (a route the preset links to is mounted at its `paths` address, under the right layout), `tools/architecture/vite-config.test.ts` (`vite.config.ts` as `vite dev` resolves it keeps one copy of `@firesio/app`, keeps the Cloudflare plugin when it is resolved again, as a dev-server restart does, and pre-bundles for the browser every package the app's browser code imports, since React Router hands the browser no scan entry), `scripts/vite-child-compiler.test.mjs` (React Router's child compiler is told apart from a restart). |
| **Architecture** | `tools/architecture/boundaries.test.ts` probes every layer of `AGENTS.md`'s "Layout" (feature sub-folders included) and the bans, each probe a file linted by the repo's config in a copy of the layout outside the repo (`tools/architecture/probe-world.ts`: nothing is written into `app/`, so a test that crawls the sources needs no exception). |
| **Shared test support** (`app/test/`) | Fixtures two tests share live here, by feature (`app/test/<feature>/`): a world that seeds tables, builds an adapter or calls a route may import whatever a test may; only tests and test support import it. |

## A test must NEVER call a real external service

Not a style preference — this has really happened. A suite that inherited live
email credentials quietly mailed a non-existent address for weeks: hundreds of
sends, an 86% bounce rate inside 24 hours, the sending domain's reputation
degraded and its daily quota exhausted. **Every test was green the whole time.**
Green is not proof of harmlessness.

So, in this repo:

- **Outbound network is blocked in `vitest.config.ts`** via the pool's
  `outboundService`, and third-party credentials are blanked or faked in the test
  env. A blocked-outbound error is **the guard working** — the fix is a fake at
  the outermost HTTP boundary, never an exception to the guard.
- Bindings — **D1, KV, R2, Queues** — are local emulations. Use them for real;
  that is the point of the Workers pool. Only the public internet is closed.
- If a test ever needs a recipient address, use a domain you own. Never
  `@example.com`, `.test`, `.invalid`, or `.localhost` (RFC-2606 reserved → hard
  bounce), and never a stranger's real inbox.
- A blocked call shows up as a 403 whose body says so: read it before changing anything.

## Real behavior, not mocks

- Mock **only the outermost external HTTP boundary** — Shopify Admin GraphQL,
  the Partner API, email. Everything below it (D1, KV, Queues, your own decisions and arithmetic)
  runs for real.
- **Never mock a model or service to assert call-args.** A test whose only
  assertion is `expect(mock).toHaveBeenCalledWith(...)` tests the
  implementation: it fails on a correct refactor and passes when the behavior
  breaks. Assert resulting **DB state** instead.
- UI assertions must connect values to their semantic label, accessible name,
  or containing region. A global substring match for a number can pass when the
  intended metric is wrong because the same digits appear elsewhere in markup.
- Forbidden: a test that fails only when you remove a mock; a partial mock
  missing fields the real API returns; test-only methods added to production
  code (helpers live in `app/test/`).
- Hard to test → the design is wrong, not the rule. Must mock everything → too
  coupled; inject dependencies. Huge setup → extract factories into
  `app/test/`. `installShop` (a shop installed the way `afterAuth` records it), `recordSends`, `tick` and `deliver` are the package's
  (`@firesio/app/preset/testing`, they take `firesio`, `env` or `exports.default` as arguments): never a copy in a test file. `app/test/sends.ts` (`setupSendRecording()`,
  called once at the top of a file like `setupTestDatabase()`) puts `recordSends`' replacement of a queue binding back after each test.

## Speed, and what it costs

The Workers project runs with `isolate: false`: files share one workerd runtime,
so the dependency graph is imported once instead of once per file (the full
suite went from ~165s to ~95s). The `workers` project boots `app/test/worker-entry.ts`, a stub,
not `workers/app.ts`, which would load the whole app into every runtime.

The **`e2e` project** (`workers/*.e2e.test.ts`) is the exception on purpose: it boots the REAL `workers/app.ts`, so a test calls it the way
Cloudflare does: `exports.default.fetch(request)`, `exports.default.scheduled(...)`, `exports.default.queue(batch)` and the `AdminApi`
entrypoint through `env.PORTAL_ADMIN_API`. Only the React Router manifest is narrowed (`app/test/server-build.ts` stands in for
`virtual:react-router/server-build` with the real route modules it lists: the webhook receiver, `/healthz`, the landing and support pages, `/auth/*` and the /app layout and home; add a route there when a test needs it). Things to know, found the hard way:
- `exports.default.queue(name, messages)` is NOT workerd's `Fetcher.queue` here: the plugin serves it as an RPC method and the handler receives
  the name string as its batch. `deliver(exports.default, queueName, bodies)` of `@firesio/app/preset/testing` passes a batch-shaped object whose `ack()`/`retry()` call back into the test.
- Miniflare delivers a message of a queue with a consumer in `wrangler.jsonc` to the Worker's `queue` handler about 5 seconds after it is sent,
  on its own clock. `recordSends(env.WEBHOOK_QUEUE)` therefore CAPTURES what the Worker sent (it does not forward it) and the test hands the body
  to `deliver()` itself: the delivery happens exactly when and as often as the test says. `record(env.WEBHOOK_QUEUE)` from `setupSendRecording()` restores the binding after each test (`vi.restoreAllMocks()` does NOT undo it: `recordSends` replaces the binding's methods, it does not spy on them).
- Calling a group the entrypoint does not define (`campaigns`: the template has none) over the binding makes the plugin print an uncaught exception of its own; assert the
  entrypoint's methods instead.
- `installShop(firesio, env, ...)` takes the typed `firesio` as it is (2.1.0 fixed the `InstallTarget` typing).
- A Node test that imports `@firesio/app` needs `cloudflare:workers` and `cloudflare:workflows` stand-ins: `vitest.config.ts` aliases them to `@firesio/app/preset/testing/cloudflare-workers` and `.../cloudflare-workflows`.

The trade-off is that **KV, R2 and in-memory binding state is not reset between
files**. A test must not rely on, or be broken by, another file's leftovers: use
unique keys per test, reset D1 with `setupTestDatabase()` (one batched delete per
test), and keep module-level mutable state out of production code (already
banned). Run `npx vitest run --sequence.shuffle.files` after adding a test that
touches KV, R2 or a rate limiter. For the inner loop, `npm run test:quick` runs
only the tests affected by uncommitted changes.

## Before claiming done

Run it and read the output. Then say what you ran.

```bash
npx vitest related --run <changed files>
npm run verify                      # typecheck + lint + full suite
```

`related` is a **subcommand, not a flag** — `--related` was removed in Vitest 4
and dies with `CACError` before a single test runs. Run the **full** suite
(`npm run verify`) when the change touches `app/db/`, `drizzle/`, money, a
webhook handler, the Shopify seam, or any build config — a migration breaks tests
that never mention it.

Never `--no-verify`. Never `.skip` a test to move on. Never weaken an assertion,
delete a check, or narrow scope silently to reach green.

### Checklist

- [ ] All relevant tests pass; output pristine
- [ ] Real code exercised; mocks only at the external HTTP boundary
- [ ] Edge cases: zero, negative, boundary, missing data, duplicate/replay, unauthorized
- [ ] Ran the commands above and reported the real result
