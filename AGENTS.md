# Agent contract

Single source of truth for working in this repo (auto-loaded by Antigravity, Cursor, and Codex directly; loaded by Claude Code through `@AGENTS.md` in `CLAUDE.md` — never duplicate this file).

**This file stays under 24 KB on purpose** (Antigravity's per-file cap). Detail lives in `.agents/rules/*.md` (dual frontmatter: `trigger: model_decision` for Antigravity, `paths:` via `.claude/rules/*.md` symlinks for Claude Code — zero duplication), in repo recipe skills (`.agents/skills/`, symlinked in `.claude/skills/`), in shared Firesio studio skills (`Firesio/skills`, installed globally once per machine via `npm run skills:sync`, never copied into app repos), and in `docs/` (never auto-loaded; search with `rg`).

## What this repo is

A **template**, and the **minimal app on `@firesio/app` 2.x+** (design: `docs/architecture.md` section 6.6 in the Firesio platform repo): ONE config file, `app/firesio.server.ts` (`createFiresio<Env>()({ identity, services, plans, members, schema, notify, i18n, on, ... })`, only what differs from the preset's defaults), the Shopify auth routes, the embedded `/app` shell (`middleware = [firesio.adminMiddleware]`, loaders and actions are `firesio.loader(...)` / `firesio.action(...)`, the frame is `AdminFrame`), the public pages, the catalogues of the app's own (the plans with their features, the roles, the words, the mail) and one-line routes that mount `@firesio/app/ui/*` pages (and the shell around them, `@firesio/app/ui/shell`: the error boundaries, `describeRequestError`). Money, plans and billing, the notify kernel and push, support, members, content, AI, background jobs and flows, the webhook inbox and GDPR purge, the Admin GraphQL client, the portal outbox, the guard, the Worker's `fetch` context and its `queue`, `scheduled` and `email` handlers and the AdminApi are **the preset's and the package's**: fix them in the `platform` repo, never copy them here. Every option, default and binding the preset reads: `node_modules/@firesio/app/src/preset/README.md`. The wider design (events, commands, libraries, the portal) is `docs/architecture.md` sections 4 to 8 in the Firesio platform repo, which a derived app does not carry: everything an agent needs to act is in this repo and in the package's README.

Derived apps replace the placeholders (`TODO:` values, the sample plans, the home page); `npm run check:placeholders` stops a deploy that still has them and is **expected to fail in this repo**. Never ask the owner for real values for a template placeholder.

## Commands

- `npm run verify`: typecheck, lint (it also enforces the layers) and the whole test suite. Run it before claiming anything done and before any push to `main`.
- `npm run skills:sync`: install/update the shared Firesio studio skills (`ux-audit`, `architecture-audit`, `shopify-polaris-2`, `shopify-extensions-and-app-proxy` from `Firesio/skills`) globally for both Claude Code and Antigravity (zero copy in this repo).
- `npm run new-app -- <slug> "<Name>"`: rename a fresh copy everywhere and list the Cloudflare resources to create (creates nothing).
- `npx vitest related --run <files>`; `npm run test:quick` for the inner loop.
- `npm run db:generate`: after changing `app/db/schema.ts` or a library's schema (`drizzle.config.ts` lists the app's schema plus `firesioSchemaPaths()` from `@firesio/app/preset/schema`). Check the SQL by hand: the app owns its migrations, a derived app holds rows, and a release applies migrations BEFORE its code is live while D1 does not roll back: **expand only**, a removal is a later `*_contract.sql` file (`.agents/rules/data.md`, `tools/architecture/migration-guard.test.ts`). The generator asks "created or renamed?" and needs a terminal.
- `npm run cf:deploy`: verify, production build, D1 migrations, deploy. Never split build and deploy. Normal releases deploy by themselves when `main` changes (Workers Builds, build command `npm run build`); the gate before them is the `pre-push` hook (`docs/OPERATIONS.md`).
- `docs/migrating-to-2.0.md`: moving an app that is on `@firesio/app` 1.x (and the template's own 2.0 move) to 2.0, in order.
- `@firesio/app` and `@firesio/portal-contract` install from GitHub Packages with a read-only `NPM_TOKEN` (`.npmrc` references the variable, never a literal token).

## Layout: the standard every app follows

This is the shape of EVERY Firesio app, the template's and a large one's alike: a derived app adds the folders below as its features need them and never invents another (a file in a folder the table does not know fails lint, `no-unknown-files`). Who may import whom is `eslint.boundaries.js`, the import bans are `eslint.config.js`, and `tools/architecture/boundaries.test.ts` proves each row with a probe file in a temporary directory outside the repo (`tools/architecture/probe-world.ts`). The template has no file yet in `app/adapters/` and `app/ai/`; `app/wiring/`, `app/notifications/`, and `app/i18n/` hold the template's starting choices. The preset's own services, adapters, guard and Worker handlers stay in `@firesio/app`; never copy one here.

| Folder | Holds | May import (of the app) |
|---|---|---|
| `app/insights.ts` | The app's Insights tracking plan: ONE `defineInsights({ events, kpis, funnels })` (plain data, a `what` on every entry) and the `declare module "@firesio/app" { interface InsightsRegister }` registration that types `services.insights.track`. Empty in the template; `createFiresio({ insights })` plugs it in (`docs/INSIGHTS.md`). Count at the SUCCESS of a use case, never in the UI. | core |
| `app/firesio.server.ts` | THE composition file, the only call of `createFiresio<Env>()` (lint bans it anywhere else but a test): the app's values (identity, `PLANS` and `counts`, `MEMBERS`, `schema`, settings, `setup`, `paths`, `retention`, metrics, content, `notify`, `i18n`, `access`) and, plugged in, the app's own `services` (ONE factory), its `jobs` and `flows`, and the handlers (`on`, `webhooks`, `queues`, `deadLetterQueues`, `cron`, built in `app/wiring/`). Only what differs from the preset's defaults. | core, db, i18n, adapters, wiring, notifications, insights |
| `app/core/*.ts` | The app-wide declarations (`identity.ts`, `plans.ts`, `members.ts`, `settings.ts`, `paths.ts`, `retention.ts`, `api-version.ts`, `polaris.ts`) and pure helpers of the whole app. | core |
| `app/core/<feature>/` | A feature's domain, pure: types, rules, zod input schemas, PORTS (interfaces), USE CASES handed ports/time/ids/secrets returning a result union (never a thrown refusal), and `vocabulary.ts` (shared value lists). Tests beside each file, in Node. | core |
| `app/db/` | Drizzle tables, nothing else. `schema.ts` is handed to `createFiresio({ schema })` (every table with a `shop` column is erased on `shop/redact`) and listed first in `drizzle.config.ts`; split into `app/db/<feature>.ts` re-exported by `schema.ts` once there are several features. | db, core's `vocabulary.ts` files |
| `app/adapters/<feature>/` | Port implementations: Drizzle over `services.db`, raw `env.DB` batch when a write joins a portal outbox statement (`.agents/rules/data.md`), KV, R2, Queue, Admin GraphQL, outside HTTP. Takes what it uses as arguments: no Worker env of its own, no React. Tests `*.workerd.test.ts` against real local bindings, each proving it cannot read another shop's row. | adapters, core, db |
| `app/wiring/<feature>.ts` | What the composition file plugs in, handed only the preset services it uses (`{ db, shop }`): feature services bound for one shop (named in `AppServices`, `app/core/app-services.ts`), plus `webhooks`, `queues`, `deadLetterQueues`, `cron`, `jobs`, `flows`, onboarding steps, staff tools. Never imports `firesio` (TS7022). | wiring, core, db, adapters, ai |
| `app/notifications/` | The app's mail (`defineNotify`, `.agents/rules/notify.md`): React Email layout (shows `unsubscribeUrl`), messages (text via `words.t`), streams (`notification@` and `support@`), `kit.ts` (`notifyKit<AppServices, Env>()`). React Email is the ONLY way to write a mail. | notifications, core, i18n, components |
| `app/ai/<feature>.ts` | One function per AI feature, handed the shop's `ai` (`fakeAi()` in its test). | ai, core |
| `app/i18n/` | Locale catalogue `locales/<language>/<namespace>.json` (languages ARE the folders; `.agents/rules/i18n.md`) read through `I18N`, `words.ts`, `labels.ts`, and completeness tests. | i18n, core |
| `app/components/<feature>/` | Presentational React (props in, markup out) and client hooks of those components. | components, i18n, core |
| `app/routes/` | Thin route modules mirroring URLs (`app/routes.ts`): `app/` (embedded admin; package pages are one-line re-exports from `@firesio/app/ui/*`), `public/`, `auth/`, `webhooks/`, `support/`, `proxy/` (`authenticate.public.appProxy` + `firesio.check`), `extensions/` (`authenticate.pos` / `authenticate.public.customerAccount` + `firesio.check`), `healthz`. Loaders/actions are `firesio.loader(permission, handler)` calling use cases from `services` — never build services or import `db`, `adapters`, or `wiring`. | routes, composition, components, i18n, core, ai |
| `app/root.tsx`, `app/routes.ts`, `app/entry.*` | Document, route table, client and server entries. | routes, composition, components, i18n, core |
| `app/test/` | Shared test support, test-only (`app/test/<feature>/`: fixtures/worlds). Nothing outside tests may import it (lint). Helpers reading `cloudflare:test` serve workerd tests only. | test-support, composition, entry, core, db, adapters, wiring, notifications, components, i18n, routes, ai, workers |
| `app/styles/` | Public SCSS (`public/`) and inlined admin skeleton CSS (`admin/skeleton.css`). | |
| `workers/` | `app.ts`: `fetch` plus `queue`, `scheduled`, `email` delegating to `firesio`, `export const AdminApi = firesio.AdminApi`; Durable Objects in `workers/<name>.ts` exported from `app.ts`. | workers, composition, core, ai |
| `tools/architecture/` | Tests pinning boundaries, schema/migrations, crons, Vite config, compatibility date, and Polaris 2 rules. | tools |
| `drizzle/`, `extensions/`, `public/`, `scripts/` | Migrations (`npm run db:generate`), Shopify extensions, static files, Node scripts. | (not in the table) |

The bans every row carries (lint): a vocabulary imports nothing and declares no function or class; core imports no React or router, no `fetch`, no query builder (`drizzle-orm`), no Worker env (`cloudflare:*`), no value of the preset (`@firesio/app`; a type is fine), no package page (`@firesio/app/ui/*`), no D1 adapter or preset part (`@firesio/app/**/d1`, `/preset/*`); adapters and wiring import no React and no Worker env (they are handed bindings); components, words, messages and AI features import no query builder and no Worker env. Everywhere outside tests: no `Date.now`, `new Date()`, `crypto.randomUUID`, `Math.random` (the preset's `services.runtime`), no `as`, `any` or `@ts-ignore`, a file at most 400 lines and a function at most 40. No mutable module state (an isolate serves many shops).

**Shared vocabularies & feature growth:** A value list core and db both need is declared ONCE in `app/core/<feature>/vocabulary.ts` (`as const` values + types only; never copied in `app/db/`); the full CHECK recipe, feature-growth walkthrough, and legacy-folder mapping live in `.agents/rules/core.md`.

**Reaching the services.** Routes, workers and wiring reach what the preset built only through `firesio` (or, in wiring, the `services` they are handed). `firesio.loader(permission?, handler)` / `firesio.action(...)` receives `request`, `params`, `shop`, `shopRecord` (already read by the guard, `null` before it exists — never read it again), `member`, `admin`, `session`, `services` (package + app services side by side), and `ai`; `firesio.from(context)` is the long form, `firesio.job({ shop, kind? }, work)` the same outside a request, `firesio.context.current().env` the typed env (never `getEnv()` or a custom `AsyncLocalStorage`). Group permissions live in `access`; stricter per-action checks use `firesio.action(permission, handler)`. `services.db` is Drizzle over `env.DB` typed by `schema`; `services.shopState(shop, row?)` / `services.shopStates(shops, rows?)` report shop state (batch reads via `services.shops.getMany(shops)`); extension backends use `firesio.check(auth, { permission, record? })`. Plans are declared ONCE (`core/plans.ts`, `definePlans`); DB-counted meters live in `counts`. Every period boundary is UTC; a shop's time zone only formats what a person reads.

**`AppServices` typing (`app/core/app-services.ts`):** Type hooks/options (`notifyKit<AppServices, Env>()`, `defineSetup<AppServices>`, `flowKit<PresetFlowTypes<AppServices>>()`) with `AppServices`, never read back from `createFiresio` (prevents circular type TS7022). A check needing a package service reads it through an app service built in `app/wiring/`.

## Shopify and the portal

- **Never write Shopify code from memory.** Use the Shopify docs/validation skills (`shopify` or `shopify-plugin:*` / Shopify dev MCP) plus Firesio's studio skills (`shopify-polaris-2`, `shopify-extensions-and-app-proxy`). Admin UI is Polaris 2 web components, never Tailwind or hand-rolled CSS. Public pages use the SCSS tokens; a stylesheet is loaded by exactly one layout's `links()`.
- Webhooks: `routes/webhooks/receive.ts` is `firesio.webhookRoute` (`firesio.webhook(request)` with the RAW `Request`; GET 405); never hand the preset the result of `authenticate.webhook` (`docs/webhooks.md`). Both tomls must subscribe the same topics at the same `/webhooks/...` URIs (`npm run check:placeholders` checks it, and the `[build]` flags `shopify app config link` drops).
- The install is recorded ONLY in `afterAuth` (the preset's `shopifyApp(...)`, `firesio.shopify`): token exchange means there is no OAuth callback. The shop row and its `shop.*` event are one D1 batch.
- Events to the portal go through the D1 outbox and the cron `drain` (`firesio.scheduled`); a portal problem never fails a merchant's request. Staff are alerted by the PORTAL (Issues, Monitors, `app.alert`, system health check), never by mail from the app. An event id holds only letters, digits, `_` and `-`. `appSlug` is our own name (`core/identity.ts`), never Shopify's app id.
- The portal learns about the app from ONE pull request to the Firesio platform repo (`docs/ADOPTING_THE_TEMPLATE.md` section 5); nothing in this repo registers it.
- Commands come from the portal to `AdminApi` (`firesio.AdminApi`: `shops`, `billing`, `system`, `staffTools`, `support`): validated by the contract, decided by the app, idempotent (`run` once per `requestId`).
- Rate limits fail CLOSED (missing or failing binding denies). KV is never relational truth. A shop out of the shop-scoped row is a 404 or empty, never another shop's data.

## AI

- The AI is the preset's, **opt-in by import**: `createFiresio({ ai: cloudflareAi() })` (`@firesio/app/ai/cloudflare`). Write features with the AI SDK shapes: `ai.text`, `ai.object`, `ai.stream`, `ai.decide` (Clef: never throws, `null` per unanswered question), `ai.model(feature)`, `ai.provider()` (`node_modules/@firesio/app/src/preset/README.md`, section "AI").
- **Never pick a model in code by default.** Cloudflare's Auto Router chooses (Workers AI models only); pin a fixed model only in `app/firesio.server.ts` (`ai: { models: { "<feature>": "@cf/..." } }`). Name every call's `feature` (`area.what`).
- Fence untrusted user/merchant/mail text: `untrustedBlock(label, text)` in the prompt and `withGuard(...)` on the system message (`@firesio/app/ai`). Verify model outputs in code (schema, threshold, or human review).
- Merchant-facing AI needs a policy: `cloudflareAi({ gate })` (`defineAiGate`, `holdGate`, `merchantsOnly`, `composeGates`). Distinguish upgrade vs wait via `isAiRefusal(error)` and `error.reason` (`forbidden`, `quota_exceeded`). A provider failure must never block the merchant's own action.
- Prompts are not stored in AI Gateway's log (`collectLog: false`, default) so `shop/redact` can erase customer text. Do not turn it on in production.

## Cloudflare invariants

- `env` comes from `cloudflare:workers` (`firesio.services()`) or `firesio.context.current().env`, never from a destructured `ctx`. No floating promises: await, or `waitUntil`. **A cron only triggers; the work is a job** on the jobs queue, and a multi-step waiting process is a flow (`.agents/rules/jobs-and-flows.md`). Long work never goes in `waitUntil`.
- **Every service in `wrangler.jsonc` has a written reason** (`.agents/rules/cloudflare.md`); **named-environment bindings are not inherited** (re-declare under `env.production`; verified by `scripts/wrangler-bindings.test.mjs`).
- `compatibility_date` is the package's ONE shared date (`COMPATIBILITY_DATE` of `@firesio/app`, held by `tools/architecture/compatibility-date.test.ts`). Do not raise it to 2026-11-17+ without testing.
- A push to `main` deploys production (Workers Builds). `.githooks/pre-push` runs `npm run verify` and the production build first and refuses the push when either is red (`docs/OPERATIONS.md`). There is no GitHub CI.
- **Rollback first, data second** (`docs/OPERATIONS.md`, "Incident"): `wrangler rollback`, then D1 Time Travel only for damaged data. Migrations expand first and contract a release later.

## No Cheating: banned, always

- No faking, stubbing, hardcoding or mocking a result so code, tests, types or builds appear to pass.
- No deleting, `.skip`-ing, weakening or commenting out tests, assertions, type checks, lint rules or gates. Never `--no-verify`.
- No swallowing errors, `as any`, `@ts-ignore`, `eslint-disable` to hide a real problem.
- Never claim "done" without running it and seeing the real result. Report failures with the real output. Say what is partial.

## Testing

Tests never call real external services (outbound network is blocked in `vitest.config.ts`); bindings run for real in workerd. Every query needs a test proving it cannot read another shop's row; every webhook consumer needs a duplicate-delivery test. A test that touches a binding runs in workerd; call `setupTestDatabase()` at the top of the file. Details: `.agents/rules/testing.md`.

## Where to look

| Area | Rule (`.agents/rules/`) | Skills (local / `Firesio/skills`) | Reference |
|---|---|---|---|
| Any code: layers, vocabularies, patterns | `core` | | |
| Tests | `testing` | | |
| D1, migrations (expand, then contract) | `data` | `add-db-table` | `docs/migrating-to-2.0.md` |
| Mail: messages, layout, streams, hooks | `notify` | | `node_modules/@firesio/app/src/notify/README.md` |
| Jobs, flows, events, cron | `jobs-and-flows` | | `node_modules/@firesio/app/src/jobs/README.md`, `.../flows/README.md` |
| Words, languages, the catalogue | `i18n` | | `node_modules/@firesio/app/src/i18n/README.md` |
| Workers, wrangler, queues, deploy | `cloudflare` | | `docs/OPERATIONS.md`, `docs/webhooks.md` |
| Insights: usage, errors, vitals, the tracking plan | | | `docs/INSIGHTS.md`, `node_modules/@firesio/app/src/preset/README.md` ("Insights") |
| Embedded admin pages (Polaris 2) | `shopify-and-ui`, `polaris-app-home`, `polaris-dashboard`, `merchant-speed` | `add-admin-page`, `audit-admin-page`, `shopify-polaris-2` | `docs/polaris-admin-guide.md`, `docs/merchant-speed.md` |
| Extensions & App Proxy | `shopify-and-ui` | `shopify-extensions-and-app-proxy` | `docs/shopify-api-invariants.md` |
| Webhooks & Shopify API invariants | `shopify-and-ui` | `add-webhook-topic`, `shopify-findings` | `docs/webhooks.md`, `docs/shopify-api-invariants.md` |
| Live end-to-end UX / IA / visual audit | | `ux-audit` (`Firesio/skills`; auto-escalates structural/platform root causes to `architecture-audit`) | |
| System, platform-native & durability architecture audit | | `architecture-audit` (`Firesio/skills`) | |
| Public pages / SCSS | `styling` | | |
| Adopting the template; upgrading | | | `docs/ADOPTING_THE_TEMPLATE.md`, `docs/UPGRADING.md`, `CHANGELOG.md`, `template-files.json` |
