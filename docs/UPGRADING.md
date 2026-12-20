# Upgrading

Two things move an app: a newer TEMPLATE tag (merge it, below) and the routine upgrades every Worker needs (the last section).
Each says what it affects and gives a checklist you can follow mechanically. The history of the template before step 13 (the
hand-written wiring, the adapters, the entitlement service) is in git (`git log -- docs/UPGRADING.md`); none of it applies to
a template that is the preset plus one config file.

> The template ships no GitHub workflow and no Dependabot. Deploys come from Cloudflare Workers Builds, which runs no test; the gates are local: the pre-commit hook (`.githooks/pre-commit`, staged lint and typecheck) and the pre-push hook (`.githooks/pre-push`, `npm run verify` and a production build before any push to `main`).

---

## template-v7.9.0: the footer's social links (optional)

Nothing is required: no dependency, config or database change. An app that wants Firesio's four accounts in its public footer takes three files from the tag and wires one line:

1. Take `app/routes/public/social-links.tsx` (`SOCIAL_LINKS` and `SocialLinks`; edit the list for other accounts) and `app/dom/SocialLinks.dom.test.tsx`, and add both to the `app` list of `template-files.json`.
2. In the public layout (`app/routes/public/layout.tsx`) `import { SocialLinks } from "./social-links";` and render `<SocialLinks />` inside the footer, next to the copyright.
3. Take the `.social`, `.social__link` and `.social__icon` rules at the end of `app/styles/public/_layout.scss`. If the app's footer is its own design, give the row the footer's own colours (`currentColor` glyphs, accent on hover and `:focus-visible`).
4. If the page emits Organization JSON-LD, add the four addresses to its `sameAs`. `npm run verify`.

---

## template-v7.8.0: `@firesio/app` 7.8.0 (no shop-domain form, every package address mounted)

From 7.4: `NPM_TOKEN="$(gh auth token)" npm install @firesio/app@^7.8.0`. Everything below is the template's own move and the cleanup it asks of an app.

1. **Remove every field for a shop domain from the public site** (App Store requirement 2.3.1): a landing form, a pricing-page form, a call-to-action band. `grep -rn 'name="shop"\|auth/login' app/routes/public app/components` lists them. An Install button is a link: the listing when `installTarget(handle).kind === "appStore"`, `/auth/login` otherwise (development). Delete the form's styles and the strings only it used, in every language. An app that reads the target through `useRouteLoaderData(<layout id>)` must check the id: a layout mounted with `{ id }` (one per language folder) is `routes/public/_layout.tsx#es`, not `routes/public/_layout`, and `undefined` there reads as "no listing". Pass the target down by context or read it from the matches, and test it through the real route table.
2. **`scripts/check-placeholders.mjs`**: take `installTargetIssues` (a blocking issue for an empty or malformed production handle) and add it to `main()`'s issues; the Turnstile warning stays a warning.
3. **Add the test** `app/routes.test.ts`: "mounts every address the package's pages link to" (`unmountedPackageRoutes({ supportUpload, ...REFUSAL_PATHS, ...your other paths }, answeredByAPage)`, see the template's test). If it fails, mount the page at the address the package links to, or change the `paths` option, never the test.
4. `npm run verify`, the production build (`CLOUDFLARE_ENV=production npx react-router build`).

---

## template-v7.4.0: `@firesio/app` 7.4.0 and `@firesio/portal-contract` 2.2.0 (Insights)

From 7.2: `NPM_TOKEN="$(gh auth token)" npm install @firesio/app@^7.4.0 @firesio/portal-contract@^2.2.0`. An app that does only that is already measured (tier 0: autocapture, errors, page views, Web Vitals as `$vital`, `$action`, job results, the package's events); no migration and no config are required. Everything below is the template's own move and the cleanup it asks of an app. `docs/INSIGHTS.md` is the manual.

1. **Remove your own Web Vitals wiring** (the package keeps the old route working for ONE more release, `LEGACY(remove-after: major)`, and while it is mounted the new reporter does NOT forward vitals, so the old path alone would stay): delete `app/routes/app/vitals.ts`, delete the `route("vitals", "routes/app/vitals.ts")` line (and its comment) in `app/routes.ts`, delete `vitalsAction="/app/vitals"` from `<AdminFrame>` in `app/routes/app/layout.tsx`, and any `<WebVitalsReporter>` of your own. Replace a test that pinned the route by the two of this template: `app/routes.test.ts` (no vitals route, nothing under `/_firesio`) and `app/routes/app/layout.frame.test.tsx` (the layout renders and passes `AdminFrame` no `vitalsAction`).
2. **The door is the Worker's**: check `workers/app.ts` wraps `fetch` in `firesio.fetch(...)` (every template app does) and that no route of yours matches `/_firesio/*`. Nothing else is wired: no route, no prop, no loader change (the remote switch travels in the door's `204` header). Take `workers/insights.e2e.test.ts` to prove it through the real Worker.
3. **`wrangler.jsonc`**: add the optional `INSIGHTS_LIMITER` ratelimit (`{ "name": "INSIGHTS_LIMITER", "namespace_id": "1007", "simple": { "limit": 120, "period": 60 } }`, a namespace id no other limiter of the app uses) at the top level AND under `env.production` (bindings are not inherited), then `npm run cf-typegen`. Optional: without it the door counts but does not limit. Confirm `USAGE` (Analytics Engine) is bound in both (`INSIGHTS_LIMITER` and `USAGE` are what the door reads and writes).
4. **Tier 1 (optional)**: take `app/insights.ts`, add `import { insights } from "~/insights"` and `insights,` to the `createFiresio` call, and add the `insights` file category to `eslint.boundaries.js` (take the file from the tag; the `tools/architecture/boundaries.test.ts` probes follow). Declare the app's events, KPIs and funnels there when it has some; take `app/insights.compile.test.ts` with it, but delete the case "an event nobody declared" for a name the plan now declares.
5. **Privacy, REQUIRED before the next production deploy**: add the "Product usage data" paragraph to the app's privacy page in EVERY language it ships (`docs/LEGAL_TEMPLATE.md` has the English and Spanish wording; adjust it if the app declares more events or keeps data differently), and have counsel approve it. The package measures the admin from the first deploy after the upgrade, linked to the shop and a pseudonymous person id.
6. `npm run verify`, the production build (`CLOUDFLARE_ENV=production npx react-router build`). Deploy, open the app in a dev store, then on the portal check that the app's `contract_version` is `2.2.0` (`/apps`, "Ask what it offers") and that the Insights page shows page views for the app.

---

## template-v4.2.0: `@firesio/app` 4.2.0

From 4.0: `npm install @firesio/app@^4.2.0`, then `npm run verify` and the production build. Nothing else: 4.1 and 4.2 only add entries a Shopify app does not use, and every default it relies on is unchanged (`CHANGELOG.md`, "template-v4.2.0"). The three live apps moved this way on 2026-11-30.

## template-v4.0.0: `@firesio/app` 4.0.0 and `@firesio/portal-contract` 2.0.0

A major release, done on three live apps (team-up, VIP Early Access, repair) on 2026-11-29. The portal answers contract 2.0 only from that day (its bridge for 1.x apps is gone), so move, deploy, then check `describe()`. An app on 3.x does, in this order:

1. `NPM_TOKEN="$(gh auth token)" npm install @firesio/app@^4.0.0 @firesio/portal-contract@^2.0.0`.
2. From the app's root run the codemod of the `platform` repo, first `node <platform>/tools/release/codemod-4.ts --dry` to read the list, then without `--dry`. It rewrites every tracked `.ts`, `.tsx`, `.js`, `.mjs`, `.json` and `.jsonc` file: `@firesio/app/ui/*`, `members`, `surface`, `devices` and `shopify` under `platforms/shopify` (`@firesio/app/ui/email` splits: the renderer is `@firesio/app/email`, the team invitation, access request, seats over the limit and review request mails are `@firesio/app/platforms/shopify/email`), the schema paths a hand-written `drizzle.config.ts` names (`./node_modules/@firesio/app/src/<folder>/d1/schema.ts`), the lint globs (`@firesio/app/*/d1` becomes `@firesio/app/**/d1`: the D1 ban must still reach `platforms/shopify/d1`), regex literals and bare source paths a test names. It is idempotent. Then `npm run typecheck`: what it reports is the next step.
3. Contract 2.0 in the app's own code and tests: `shops()` is `accounts()` (`getStanding`, `block`, `unblock`, `facts`) and `shopify()` (`requestReview`, `adminQuery`); events are `account.joined`, `account.left`, `account.returned`, `account.classified` (emitter `accountJoined`...) instead of `shop.*`; metric keys are `accounts.joined|left|active`; a support author is `customer`; `env.d.ts` types `AccountsCommands`. A staff tool placed on a shop is `placement: "account"`. The package changeset of 4.0.0 lists every name.
4. `npm run db:generate`, then EDIT the SQL so it only expands (a release migrates before the new code is live): `shop_subscriptions` gains `store` (default `shopify`), `environment` (default `production`), `store_state` and `state`. DELETE any generated `DROP INDEX` (team-up's was `notify_deliveries_dedupe_unique`: the drop goes in a `*_contract.sql` one release later). An app that mirrors `shop_subscriptions` in its own schema (repair does: `plan_subscriptions`) adds the four columns there too, and its stored-subscription mapping accepts the interval `weekly`; `app/migrations.test.ts` (`baseline` is your last migration before this one) fails a drop outside a contract file.
5. `npm run verify`, the production build (`CLOUDFLARE_ENV=production npx react-router build`).
6. Deploy (Workers Builds applies the migration, then deploys). On the portal check: the app's `contract_version` is `2.0.0` (`/apps`, "Ask what it offers"), a shop's page shows its plan, standing and tickets, the real-store count and MRR are what they were before, and `system_health` shows no new alert.

---

## template-v3.4.0: `@firesio/app` 3.4.0 and `@firesio/portal-contract` 1.6.0

An app on 3.3 does, in this order (the package's `packages/app/CHANGELOG.md`, 3.4.0, lists every change):

1. `NPM_TOKEN="$(gh auth token)" npm install @firesio/app@^3.4.0 @firesio/portal-contract@^1.6.0`, then `npm run typecheck` and `npm run lint`. Fix what the new types report by the changelog; the template needed nothing.
2. `npm run db:generate`, then EDIT the SQL so it only expands (a release migrates before the new code is live): keep the new `notify_deliveries_dedupe_shop_unique` index and the new tables, DELETE the
   generated `DROP INDEX notify_deliveries_dedupe_unique` (the drop goes in a `*_contract.sql` one release later; no comments in the SQL). `app/migrations.test.ts` (set `baseline` to your last
   migration before this one) fails on a drop outside a contract file. The package schema now has `notify_pending_events` (webhook events that arrive before their delivery) and `push_sent`; both are created, empty and harmless.
3. Config: `endpoints: { proxyMaxAgeSeconds }` only if 300 s of signed app proxy URL freshness (now ON by default; `0` turns it off) is wrong for the app. Nothing else is required.
4. Check the behaviour changes against the app's own code: an `access` rule on a path now also covers its `.data` request; an app comparing `devices` `normalisedPath` with a raw path; an app that read the
   proxy limiter key by hand; `isEmail`/`isLink` refusing addresses and links that were accepted; `services.grants` is the read-only reader plus `create`/`revoke` (both go through the funnel and throw when it cannot commit);
   an exhaustive `switch` over the news, cms refusal reasons needs a `"stale"` case; flows named `guard:<n>` are now `guard2:<n>` (a running instance runs its stop checks once more).
5. Opt-in, only when wanted: WhatsApp (`messaging: { channels: { whatsapp: { connectors: [twilio({ channel: "whatsapp" })] } } }` and `firesioSchemaPaths({ messaging: true })`), the content revisions and versions, the
   devices and campaigns features. Declare nothing in the portal's `declared-apps.ts` for them until they are on. `system().describe()` needs no config: the portal reads the groups the app has.
6. `npm run verify`, the production build (`CLOUDFLARE_ENV=production npx react-router build`).

---

## template-v1.0.0: the minimal app on `@firesio/app` (roadmap step 13, ticket 17)

A NEW BASELINE, not an increment. An app built on the earlier template does not merge this tag: it moves one feature at a time onto the
libraries (roadmap step 14, repair first), keeping its tables (the libraries' schemas keep the template's table and column names, so most need no
migration) and its own business rules. A NEW app starts here with `npm run new-app`.

Taking a LATER tag into an app that started here: merge it; the `template` files in `template-files.json` come over unchanged, the `app` files are yours;
read the tag's entry in `CHANGELOG.md` for anything to do besides the merge (a schema addition is a new migration you generate with `npm run db:generate`;
a package bump is `npm install @firesio/app@<range>`). Run `npm run verify` before and after.

What this tag removed from the earlier template, and where it went: money, billing and entitlements, notifications and Web Push, support, members, the text
units, AI, the webhook inbox, the GDPR purge, the Admin client, the guard, the Worker's handlers and the AdminApi are `@firesio/app` (the preset at its root, one subpath per library); the staff console, MCP, campaigns and the `api/v1` routes are the portal's
job (or gone); the Partner-history sweep, the uninstall probe and the scope log were not carried (see the report that came with step 13; the uninstall probe has since come back as a step of the preset's hourly cron).

---

## Routine upgrades (any app on this template)

**Admin API / webhook version.** ONE decision: the package's default (`ADMIN_API_VERSION` of `@firesio/app/shell`, `2026-10`, which
`createFiresio({ shopify: { apiVersion } })` follows unless the app chooses another) and `api_version` in `[webhooks]` of BOTH
`shopify.app.toml` and `shopify.app.dev.toml`. A newer package moves the first; change the two tomls in the same commit;
`npm run check:placeholders` refuses a mismatch (it reads the package's file). Before moving, read the release notes of the new version in full (shopify.dev
changelog) and validate every Admin operation of the app against it with the Shopify skill's `validate.mjs`; record what you
read in `docs/shopify-api-invariants.md`. Production apps: deploy the Worker first, then `shopify app deploy`, in separate commits
from any queue, cron, secret or migration change.

**`@firesio/app` and `@firesio/portal-contract`.** `npm install @firesio/app@<range> @firesio/portal-contract@<range>` with
`NPM_TOKEN` in the environment (never in a file), then `npm run verify`. Before 1.0 a minor version may break: read the release's
entry in the package's CHANGELOG (`packages/app/CHANGELOG.md` in the Firesio platform repo; the installed package carries its
READMEs, not its CHANGELOG) and this template's `CHANGELOG.md`, which says what an app on the template does. A library that gained
a table or a column makes `tools/architecture/schema-drift.test.ts` fail until `npm run db:generate` writes the migration (read the
SQL: the app owns its migrations, and its database holds rows); `drizzle-kit generate` must then report no changes. When a library
RENAMED a table, drizzle-kit asks whether the new one is "created or renamed": answer renamed, so the migration is
`ALTER TABLE ... RENAME TO` and the rows stay (a drop and a create would lose them), and add a case to
`tools/architecture/migration-rows.test.ts`. The preset's README (`node_modules/@firesio/app/src/preset/README.md`)
lists every option and binding; a new required binding goes in `wrangler.jsonc` at the top level AND `env.production`.

**Cloudflare: wrangler and `compatibility_date`.** `npx wrangler types` after any `wrangler.jsonc` change (`npm run verify`
fails on a stale `worker-configuration.d.ts` through `wrangler types --check`). Do NOT raise `compatibility_date` to 2026-11-17 or
later without testing: the new module registry becomes the default. `nodejs_compat` stays listed even where it is already the default.

**Node.** Develop on Node 24 or 26 (`engines` is `>=24.15`). `.nvmrc` stays `24` on purpose: it also selects the Node version of
Cloudflare Workers Builds (the build that migrates and deploys), whose default is Node 24. Change `.nvmrc` and the README's `Runtime`
row together only after a Workers Builds run on the newer Node.

**TypeScript** stays on 6.0.x while `typescript-eslint` declares `typescript <6.1.0`.

**The admin bundle budget** (`scripts/bundle-budget.mjs`, run by `npm run build`): never raise it to make a build pass. A package bump that fails it has put something in every page: find which chunk grew (`react-router build --sourcemapClient`, sum the sources per chunk), fix the cause in the app or report the package-side gap (entry, size, what to split). 2.0.0 -> 2.1.1 went 227 KB -> 167 KB this way.

**Moving from 1.x to 2.x** is `docs/migrating-to-2.0.md`.

**Every upgrade ends with**

```bash
npm run verify                                   # cf-typegen:check, typecheck, lint, every test
CLOUDFLARE_ENV=production npx react-router build
npx drizzle-kit generate                         # "No schema changes"
npm audit --omit=dev
```
