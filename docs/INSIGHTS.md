# Insights: what merchants do, what breaks, what is slow

Every Firesio app measures behaviour, features and errors the same way, and the portal (and its agent, over MCP) reads it: which features are used and by which shops, where a merchant gets stuck, what throws in the browser. Design: `docs/tickets/66-insights.md` in the Firesio platform repo (not carried by a derived app). The package's manual: `node_modules/@firesio/app/src/preset/README.md` ("Insights"), `.../insights/README.md` (the library and the browser collector), `.../platforms/shopify/ui/insights/README.md` (the reporter). Needs `@firesio/app` 7.4.0 and `@firesio/portal-contract` 2.2.0.

## The three tiers: each is optional, tier 0 is enough

| Tier | The app does | The app gets |
|---|---|---|
| **0. Upgrade the package** | Nothing: no line of code. The template is already here | Autocapture in the embedded admin (clicks, form submits, rage clicks, dead clicks, page views, uncaught errors and rejections, error boundaries, Web Vitals as `$vital`); a `$action` for every `firesio.action` and `intentAction`; the result of every job; flag exposure; the package's own events (billing, members, support, settings, messages, webhooks) and every contract event (`account.joined`, `subscription.changed`, `support.*`, ...) as a free funnel step |
| **1. `app/insights.ts`** | Declares the app's own business events, KPIs and funnels: plain data, each with a `what` | `services.insights.track(name, props)` typed by the plan (a name that is not in it does not compile); nightly KPIs; funnels of its own |
| **2. `data-track`** | Adds `data-track="save-quote"` to the few buttons whose automatic key is not readable | A readable click map. The portal says which buttons need it (ranked "unnamed elements"): do not guess |

A tier-3 piece (POS and admin UI extensions: wrap the one `fetch` with `withInsights` of `@firesio/app/insights/client`) is not in this template, which has no extension that calls an API.

## What the template wires (nothing to do, listed so nothing is a surprise)

- **The door is the Worker's, not a route.** `firesio.fetch` (already wrapping `fetch` in `workers/app.ts`) answers `POST /_firesio/insights` BEFORE React Router: it checks the Shopify session token itself (HS256 with `SHOPIFY_API_SECRET`), reads no member and takes no seat, and answers a bodyless `204`. The app has no route, no route-config line and no prop for it. `workers/insights.e2e.test.ts` calls it through the real Worker; `app/routes.test.ts` pins that no route claims `/_firesio`.
- **The reporter is `AdminFrame`'s**, on by default on every surface (`insights={false}` turns it off). It is a lazy chunk loaded when the browser is idle, so the admin's first paint does not grow.
- **The remote switch needs no loader change**: every `204` of the door carries the portal's current switch (on or off, sample rate, silenced event names) in the header `x-insights-config`, and the reporter obeys it after each flush. A flooding event is switched off from the portal without a deploy.
- **Web Vitals are `$vital` events** of the same reporter. The old path (`vitalsAction`, `WebVitalsReporter`, a `/app/vitals` route) is removed from the template: while any of them is set the new reporter stands aside, so keeping it would send vitals the old way only.
- **Where it is written**: the `USAGE` Analytics Engine dataset (the same binding as before; about three months of raw events), the remote switch in the `SESSION` KV (`firesio:insights:config`), no D1 table and no migration. `INSIGHTS_LIMITER` (optional Rate Limiting binding, top level and `env.production` of `wrangler.jsonc`) holds a loop per shop to 120 batches a minute; unbound it lets everything in.

## Adding an event, a KPI or a funnel (tier 1)

Edit `app/insights.ts` (its header comment has the shapes). Every entry needs a `what`, one plain sentence: the portal and an agent read it to understand the number.

```ts
import { count, defineInsights, oneOf } from "@firesio/app/insights";

export const insights = defineInsights({
  events: { "quote.sent": { what: "The merchant sent a quote to a customer", props: { items: count(), channel: oneOf("email", "sms") }, funnel: true } },
  kpis: { "quote.approval_rate": { what: "Share of sent quotes that were approved", unit: "ratio", read: (c: { sent: number; approved: number }) => (c.sent === 0 ? null : c.approved / c.sent) } },
  funnels: { first_quote: { what: "From install to the first quote sent", steps: ["$install", "quote.sent"] } },
});
```

Then count it where it SUCCEEDS, in the use case (never scattered through the UI): `services.insights.track("quote.sent", { items: 3, channel: "email" })`. The shop, the person (an HMAC, never an id), the surface and the deploy come from the request that is open, with no database read; it never throws and never waits, and outside a request it does nothing. The `declare module "@firesio/app" { interface InsightsRegister ... }` block at the bottom of the file is what types `track`: keep it, and `app/insights.compile.test.ts` fails if an unknown name starts to compile. Props are numbers, flags and closed sets (`count()`, `flag()`, `oneOf(...)`, `bucket(...edges)`): there is no free-text prop, on purpose.

## What is collected, and what never is

Collected (every event is linked to the shop; the person is an HMAC of the Shopify user and the shop, not reversible without a server secret):
- which feature was used (a button's stable key such as its id, a link target or an icon, never its words), the page (its route with ids removed), when, on which surface (admin, POS, phone), in which plan and country;
- technical errors: an error's shape and its code frames (function, file, line), never its message; the ten steps before it as tokens; Web Vitals (LCP, CLS, INP, ...);
- the result of server actions and jobs (ok, invalid, error) and the events the package already knows (a plan changed, a member joined, a ticket opened).

NEVER collected: text a person typed or read, input values, query strings, customer or order data, emails, phone numbers, names or any id of a customer, cookies. The browser collector keeps a per-tab session id in `sessionStorage` that expires after 30 idle minutes. Nothing is sent to a third party: the data stays on Cloudflare (Analytics Engine, and the portal's own database), with no analytics vendor in between.

Retention: raw events about three months (Analytics Engine); daily counts per shop are kept by the portal and erased with the shop (`account.redacted`).

## Where the portal shows it

The portal's Insights page (staff only, sidebar "Insights"), one tab per question: Overview (what is notable this week), Usage (which features, which shops, the click map, and the "unnamed elements" that would benefit from a `data-track`), Problems (browser errors with their fingerprint, version and number of shops) and Catalogue (what the app declares, read through `system().describe()` at the next health check after a deploy, within 15 minutes). The funnels and "after a deploy" views come in a later portal release. Web Vitals keep the layout the old reporter wrote, so the portal's `app_vitals` reads old and new data alike. The same data is available to the portal's MCP tools.

## Privacy: required, not optional

Measuring product usage is processing personal data of the merchant's staff (a hashed user id, behaviour). Before the app goes live, the privacy page must say so, in every language the app ships. Wording and checklist: `docs/LEGAL_TEMPLATE.md`, "Product usage data", and `docs/ADOPTING_THE_TEMPLATE.md`, section 2. To stop the browser side in this app, pass `insights={false}` to `AdminFrame` (`app/routes/app/layout.tsx`); staff can also switch Insights off for an app from the portal (the door then answers 404 and the collector stops).
