> **This template has moved to the Firesio platform repo: [`templates/shopify`](https://github.com/Firesio/platform/tree/main/templates/shopify).**
>
> Nothing changes here any more. Its versions continue there from `template-shopify-v8.0.0`; the tags `template-v*` stay here for the apps that came from them.
>
> - A new app: `npm run new-app -- shopify <slug> "<Name>"` in the platform repo.
> - An app made from this repo: `docs/UPGRADING.md` of the template there, "template-shopify-v8.0.0".

# Shopify Cloudflare App Template

The shell every Firesio Shopify app starts from, on **Cloudflare Workers** (React Router 7, D1, KV, R2, Queues, Cron, Email) and **`@firesio/app`**, one package with a preset
(`createFiresio`). The template is the minimal app of section 6.6 of the platform design (`docs/architecture.md` in the Firesio platform repo): one config file
(`app/firesio.server.ts`), `routes.ts` written by hand, a Worker entry of a few lines, one-line routes that mount the pages of
`@firesio/app/ui/*`, and what is Shopify's and the app's own (auth routes, the embedded `/app` shell, the public pages, the plans
and roles). Everything that two apps would copy (money, plans and billing, notifications and push, support, members, content, AI,
the webhook inbox and GDPR purge, the Admin GraphQL client, the portal outbox, the guard, the Worker's handlers and the AdminApi)
is the preset's. The design (sections 4 to 8, 6.5, 6.6) lives in the Firesio platform repo, which a derived app does not carry; every option and binding the preset reads is documented in `node_modules/@firesio/app/src/preset/README.md`.

Staff operate the app from the **portal**, not from the app: there is no staff console here. The app sends the portal events (install,
uninstall, plan changes, redactions, a daily snapshot) through a D1 outbox, and answers its commands through the `AdminApi` entrypoint the preset provides (`export const AdminApi = firesio.AdminApi` in `workers/app.ts`).

## Stack

| | |
|---|---|
| Runtime | Workers + Static Assets, React Router 7 (SSR, `future.v8_middleware`), Vite 8 |
| Shopify | `@shopify/shopify-app-react-router` (token exchange, App Store distribution), Polaris web components, App Bridge |
| Data | D1 (Drizzle: the preset's and the libraries' `/d1` schemas plus the app's own, in one migration history), KV (sessions), R2 (attachments) |
| Libraries | `@firesio/app` (the preset at the root; subpaths `core`, `money`, `plans`, `shopify`, `support`, `members`, `notify`, `content`, `ai`, `portal-client`, `ui/*`) and `@firesio/portal-contract` |
| Tests | Vitest 5 in workerd with real D1/KV/R2/Queues, Node for pure code, `node --test` for scripts. The project is the file name: `*.e2e.test.ts` boots the real Worker, `*.workerd.test.ts` (and anything under `app/routes/` or `workers/`) runs in workerd, the rest in Node |

## Start a new app

```bash
gh repo create my-new-app --template Firesio/shopify-cloudflare-app --private --clone
cd my-new-app
export NPM_TOKEN=...            # a read-only (read:packages) token for the @firesio packages (`@firesio/app`, `@firesio/portal-contract`); .npmrc only references it
npm install
npm run skills:sync             # once per machine: installs Firesio/skills (ux-audit, architecture-audit, shopify-polaris-2, shopify-extensions-and-app-proxy) globally for Claude Code + Antigravity
npm run new-app -- repair-service-ops "Repair Service Ops"   # renames everything, lists the Cloudflare resources to create
cp .dev.vars.example .dev.vars   # then fill it in
npm run config:link:dev          # dev Shopify app (rewrites shopify.app.dev.toml: diff it)
npm run db:migrate:local
npm run dev
```

`new-app` creates nothing in Cloudflare or Shopify: it edits files (it also blanks both `client_id` values, which `config:link:*` fill in) and
prints the commands (D1, KV, R2, the webhook queue and its DLQ, secrets) and the portal registration. `npm run check:placeholders`
fails until every placeholder is replaced; that is its job.

## Register the app with the portal

Staff operate the app from the portal, which learns about an app from ONE pull request to the Firesio platform repo (a declaration plus a
service binding to `<slug>-production`). The steps are in [`docs/ADOPTING_THE_TEMPLATE.md`](docs/ADOPTING_THE_TEMPLATE.md), section 5; the app's own half (the `PORTAL_EVENTS`
producer and `export const AdminApi = firesio.AdminApi`) is already here.

## Layout

The standard shape of every Firesio app (the full table, what each folder may import and how a feature grows: `AGENTS.md`, "Layout" and `.agents/rules/core.md`;
`eslint.boundaries.js` and `eslint.config.js` enforce it, `tools/architecture/boundaries.test.ts` proves it). Folders marked (empty) have no file in
the template: a derived app fills them as its features need, one sub-folder or file per feature.

```
app/
  insights.ts        the app's tracking plan (`defineInsights`, plain data, empty by default) and its `InsightsRegister` registration
  firesio.server.ts  THE composition: `createFiresio<Env>()({ identity, services, plans, members, schema, notify, i18n, on, ... })`, only what
                     differs from the preset's defaults, plus the app's own `services` (ONE factory), `jobs`, `flows` and handlers (`on`,
                     `webhooks`, `queues`, `cron`) from wiring/
  core/              the app's declarations (identity, plans, MEMBERS, settings, AppServices, retention) and pure helpers
  core/<feature>/    (empty) a feature's domain, pure: types, rules, input schemas, ports, use cases handed their ports, time and ids;
                     vocabulary.ts, the value lists its rows store (the one file of core db imports, for its CHECK constraints)
  db/                the app's own Drizzle tables (schema.ts; one file per feature once there are several)
  adapters/<feature>/ (empty) the ports implemented over D1 (`services.db`), KV, R2, Queues, the Admin GraphQL API, outside HTTP
  wiring/            the template's two small services, its (empty) jobs and its staff tools; a feature's services bound for a shop and its
                     handlers, handed the preset's services (`wiring/<feature>.ts`); plugged in by firesio.server.ts
  notifications/     the app's mail (`defineNotify`): the React Email layout, the sample welcome message, the hook examples
  ai/<feature>.ts    (empty) one function per AI feature, handed the shop's `ai`
  i18n/              the app's words (`locales/<language>/app.json`: English and Spanish), label builders and the completeness test
  components/        presentational React (`components/<feature>/` once there are several)
  routes/            thin: app/ (embedded; `middleware = [firesio.adminMiddleware]`; `app/<feature>/`, and one-line files mounting
                     @firesio/app/ui/*, the support file staging route included), public/, auth/, webhooks/, support/, healthz;
                     proxy/ and extensions/ when the app has an app proxy or an extension backend
  test/              shared test support, test-only (test/<feature>/: fixtures and worlds that seed tables, build adapters, call routes)
  styles/            SCSS of the public pages
workers/       app.ts: fetch, then `firesio.queue`, `firesio.scheduled`, `firesio.email` and `AdminApi = firesio.AdminApi`
drizzle/       the app's migrations (a baseline and one per library release since; the libraries' tables included)
tools/         architecture tests; eslint.boundaries.js is the layer table
```

The layers and the bans (no `as`, no `any`, no `Date.now` or `randomUUID` outside tests (the preset's runtime reads them), files at most 400 lines, functions at
most 40) are enforced by `npm run lint`; `npm run verify` runs typecheck, lint and every test. There is no GitHub CI:
the `pre-push` hook (`.githooks/pre-push`) runs it plus a production build before any push to `main` and refuses the push when either is red.

## What an app writes

Plans (`app/core/plans.ts`: `definePlans({ features, plans })`, declared once; the plans page, its comparison rows and its usage
meters are generated from it), roles and permissions (`members.ts`), the identity (`identity.ts`), its settings groups (`settings.ts`),
its own features (domain in `app/core/<feature>/`, tables in `app/db/`, queries and API calls in `app/adapters/<feature>/`, bound in
`app/wiring/<feature>.ts`, pages in `app/routes/app/<feature>/`), its words in another language (label objects in `app/i18n/`, passed as `labels`),
how long it keeps a support conversation no shop owns (`app/core/retention.ts`), and
the options of `createFiresio` in `app/firesio.server.ts` that differ from the defaults: `content` and `notify` (the
preset sends the support mails with its own English texts), `metrics` (your own keys next to the standard ones), `access`, `ai`,
`support` (`false` leaves support out; `support.staffUrl` puts the portal's ticket address in the staff alert mail), `purge` and `customerData` for tables and customer data of its own. Everything else is the
preset's: see `node_modules/@firesio/app/src/preset/README.md` (every option, its default and the bindings it reads).

## Insights

The app measures how it is used and what breaks, with no code (`docs/INSIGHTS.md`): tier 0 is the package itself (autocapture of the embedded admin, page views, browser errors, Web Vitals as `$vital`, a `$action` for every action route, job results and the package's own events, read by the portal and its agent); tier 1 is the one file `app/insights.ts` (`defineInsights({ events, kpis, funnels })`, each entry with a `what`, plugged into `createFiresio({ insights })`, and `services.insights.track(name, props)` typed by it); tier 2 is `data-track="..."` on the few buttons the portal says are unnamed. The Worker's door `POST /_firesio/insights` (inside `firesio.fetch`) takes the browser's batches: no route, no migration, no table. Never collected: text, input values, query strings, customer data, cookies; the person is a hash. **Adopting the template requires the privacy page's "Product usage data" paragraph in every language the app ships** (`docs/LEGAL_TEMPLATE.md`).

## Two Shopify apps: dev and prod

`shopify app dev` rewrites `application_url` and `redirect_urls` to the current
tunnel URL every run. Pointed at your production app, that repoints live
merchants at a tunnel on your laptop. So there are two configs, each linked to
its own app in the Dev Dashboard — every project started from this template
creates its own pair, since `client_id` ships empty:

| File                   | App        | `automatically_update_urls_on_dev` | Used by                       |
| ---------------------- | ---------- | ---------------------------------- | ----------------------------- |
| `shopify.app.dev.toml` | "My App (Dev)" | `true` — tracks the tunnel      | `npm run dev`, `deploy:dev`   |
| `shopify.app.toml`     | "My App"   | `false` — URL is fixed             | `npm run deploy:prod`         |

Keep `[access_scopes]` and the webhook list in sync between them: a scope that
exists in only one env produces bugs that reproduce in only one env.

**`shopify app config link` rewrites the file it links** (`npm run config:link:dev` rewrites `shopify.app.dev.toml`), and it has been seen to
DROP the webhook subscriptions and the `[build]` flags (`automatically_update_urls_on_dev`, `include_config_on_deploy`) with nothing said. Read the
diff after every link, and run `npm run check:placeholders`: it refuses a pair of tomls that do not subscribe the same topics at the same
`/webhooks/...` URIs (the uninstall topic and the three compliance topics are always required), and a `[build]` section that lost its flags
(production: `automatically_update_urls_on_dev = false`, `include_config_on_deploy = true`; dev: both `true`).

## The Shopify CLI

`scripts/shopify.mjs` wraps every CLI call, and all the `npm run` Shopify
scripts go through it. It runs this repo's `@shopify/cli` devDependency (the
version is pinned in `package.json`) instead of whatever `shopify` is on your
`PATH`.

The login session is the **normal one**: the CLI uses your real `HOME`, so the
account you are already logged into on this machine (`shopify auth login`) is
the one this project uses, like any other Shopify app. There is no per-project login.

In dev the Workers AI binding is **off** by default (the spam check then answers "no opinion"), because it has no local
simulation and turning it on opens a session on Cloudflare at every start. Use `DEV_REMOTE_BINDINGS=1 npm run dev` when
you are working on an AI feature; it needs `wrangler login` and bills real usage.

`npm run dev` hides wrangler's own warnings (`WRANGLER_LOG=error`, set by `scripts/shopify.mjs` for `app dev` only), chiefly
"Missing required secrets": the Shopify CLI injects `SHOPIFY_API_SECRET` itself and the other names are optional locally;
`secrets.required` still guards the production deploy. Run `WRANGLER_LOG=warn npm run dev` to see them again.

Output that comes from tools and cannot be turned off from the app: the Shopify CLI's extension build lines, `app-logs | Error
while polling app logs. Retrying in 5 seconds.` (the CLI starts log polling only when the app has a Function extension and
repeats that line while Shopify's `app_logs/poll` endpoint answers 401, 429 or 5xx; there is no flag for it), Vite's
"`envFile` option is deprecated" (from `@react-router/dev`), and `config.future.expiringOfflineAccessTokens true` (a stray
`console.log` in `@shopify/shopify-app-react-router` 3.0.2's token exchange).

`npm run dev` checks the theme app extension server's default port (`9293`) and
GraphiQL's default port (`3457`) before starting Shopify CLI. If another process
owns either port, the wrapper passes the next available port via the matching
CLI flag; Shopify CLI prints the selected URLs.

## Deploying

```bash
npm run cf:deploy
```

That is `verify` -> production build -> D1 migrations -> `wrangler deploy`, in one step on purpose. **Never build and deploy
separately**, and never run a bare `wrangler deploy`: `@cloudflare/vite-plugin` bakes the resolved environment into
`build/server/wrangler.json` at **build** time, and `wrangler deploy --env production` on a dev build silently ships localhost vars with
placeholder ids. `CLOUDFLARE_ENV=production` at build time selects `env.production`.

Wrangler environments do **not** inherit bindings, vars, triggers or routes: `env.production` re-declares every one, and
`scripts/wrangler-bindings.test.mjs` fails when the two lists differ. `cf:deploy` refuses to run while a production binding still says
`REPLACE_ME` or a launch value is a placeholder (`npm run check:placeholders`), and so does the Workers Builds build (`scripts/ci-release.mjs` runs the same
check before it touches D1). Production answers on ONE custom domain: `env.production` has `routes: [{ "pattern": "<the host of SHOPIFY_APP_URL>", "custom_domain": true }]`,
`workers_dev: false` and `preview_urls: false` (the check refuses `REPLACE_ME` there and a host that is not `SHOPIFY_APP_URL`'s), and the webhook queues are exactly
`<slug>-webhooks` / `<slug>-webhooks-prod`, each with its dead-letter queue `-dlq` / `-dlq-prod` (both consumed by this Worker; create them before the first deploy), with the slug of `app/core/identity.ts`.

Required secrets (`secrets.required` in `wrangler.jsonc`; set with `wrangler secret put <NAME> --env production`): `SHOPIFY_API_SECRET`,
`ATTACHMENT_TOKEN_SECRET`, `EVENT_HASH_SECRET` (the key every app and the portal hash events with; `EVENT_HASH_KEY_ID`, a var, is the public
half) and `PARTNER_API_TOKEN`. The preset treats `PARTNER_API_TOKEN` as optional; this template requires it by choice, because the plan
a shop is on is read from Shopify's Managed Pricing through the Partner API (`PARTNER_ORG_ID` and `PARTNER_APP_ID` are vars). Optional,
not declared: `TURNSTILE_SECRET_KEY` (the support form's bot check), `SHOP_CUSTOM_DOMAIN` (only an app that serves a shop's custom
domain), `SHOPIFY_API_SECRET_PREVIOUS` (only while rotating the Shopify secret), `SETTINGS_SECRET_KEY` (seals the `secret()` fields of the `settings` library at rest; base64 of 32 random bytes; an app that declares no settings has no use for it). `SHOPIFY_API_KEY` is a public client id.

Workers Builds installs the private `@firesio` packages only if the build has `NPM_TOKEN` (section 3 of the platform design says this is
**not yet verified**); the fallback is to deploy from GitHub Actions.

**Migrations retry on a transient Cloudflare 5xx** (`scripts/migrate.mjs`): applying them is idempotent, which makes the retry correct.

## Scripts

`npm run verify`, `skills:sync`, `new-app`, `dev`, `build`, `db:generate`, `db:migrate:local`, `db:migrate`, `cf:deploy`, `check:placeholders`,
`cf-typegen` (after every `wrangler.jsonc` change; `worker-configuration.d.ts` is committed on purpose; `cf-typegen:check` is part of `verify`), the Shopify wrappers (`config:link:*`, `deploy:*`, `generate`, `env`).

The Admin GraphQL client has no codegen here (no document uses it yet). Add it with the first Admin GraphQL document: `npm i -D @shopify/api-codegen-preset graphql-config`, a `.graphqlrc.ts` with `shopifyApiProject({ apiType: ApiType.Admin, apiVersion, documents: ["./app/**/*.{ts,tsx}"], outputDir: "./app/types" })` (`apiVersion`: `ADMIN_API_VERSION` of `@firesio/app/shell`), a `graphql-codegen` script, and `app/types/` in `.gitignore`; follow the `shopify-plugin:shopify` skill for the document itself.

## Dependency overrides: do not remove

The `overrides` in `package.json` pin transitive packages (`undici`, `esbuild` under `@esbuild-kit`)
to patched versions. Remove one only after checking `npm audit` without it.

## Conventions for agents

Works identically in **Antigravity** and **Claude Code** (plus Cursor and Codex) with zero duplicated files:

- `AGENTS.md` is the single root contract (under Antigravity's 24 KB limit); `CLAUDE.md` is a 1-line `@AGENTS.md` include for Claude Code.
- `.agents/rules/*.md` are the canonical per-area rules with dual frontmatter (`trigger: model_decision` + `description:` for Antigravity, `paths:` for Claude Code), symlinked in `.claude/rules/*.md`.
- `.agents/skills/*/SKILL.md` are the repo's local recipe skills (`add-admin-page`, `add-db-table`, `add-webhook-topic`, `audit-admin-page`, `shopify-findings`), symlinked in `.claude/skills/*`.
- Shared Firesio studio skills (`ux-audit`, `architecture-audit`, `shopify-polaris-2`, `shopify-extensions-and-app-proxy` from `Firesio/skills`) are never copied into app repos — run `npm run skills:sync` once per machine to install/update them globally for both Claude Code and Antigravity.
- `docs/` is reference (never auto-loaded). `scripts/agent-docs.test.mjs` enforces the zero-duplication contract. Changing the template: edit `CHANGELOG.md` and `template-files.json` (a tracked file must be classified as the template's or the app's), and say in the entry what a derived app does besides the merge.
