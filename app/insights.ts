import { defineInsights } from "@firesio/app/insights";

/**
 * What the app measures (Insights, `@firesio/app` 7.3, tier 1). EMPTY ON PURPOSE: with this file as it is (or with no file at all) the app already sends, with no
 * other line of code, the clicks, rage and dead clicks, page views, browser errors and Web Vitals of the embedded admin, a `$action` for every action route, the
 * result of every job and the package's own events (billing, members, support, settings, messages, webhooks). Add to it only what that cannot know: a thing of
 * YOUR business that the portal and its agent should be able to count, compare and follow.
 *
 * Data, not code, and every entry needs a `what` (one plain sentence: it is what the portal and an agent read to understand the number; a missing one does not compile).
 * A name is lower case words joined by dots; `$` is the package's.
 *
 *   events: {
 *     // A props value is a number, a flag or a closed set, never free text (`count()`, `flag()`, `oneOf(...)`, `bucket(...edges)` of `@firesio/app/insights`).
 *     "quote.sent": { what: "The merchant sent a quote to a customer", props: { items: count(), channel: oneOf("email", "sms") }, funnel: true },
 *   },
 *   // A figure computed by a pure function from data the app already holds, written once a night as `$kpi:<name>`.
 *   kpis: { "quote.approval_rate": { what: "Share of sent quotes that were approved", unit: "ratio", read: (counts: { sent: number; approved: number }) => (counts.sent === 0 ? null : counts.approved / counts.sent) } },
 *   // Steps are event names: yours, the package's, a system one (`$install`) or a contract event (`account.joined`).
 *   funnels: { first_quote: { what: "From install to the first quote sent", steps: ["$install", "quote.sent"] } },
 *
 * Count an event where it SUCCEEDS, in the use case, never in the UI: `services.insights.track("quote.sent", { items: 3, channel: "email" })`. The shop, the person (an
 * HMAC, never an id), the surface and the deploy come from the request that is open; outside a request (a job that opened none) it does nothing. A name that is not
 * in this file does not compile, because of the registration below. Buttons need nothing: the browser collector names them (`data-track="save-quote"` only where its
 * automatic key, an id, a link or an icon, is not readable; the portal says which buttons need one).
 */
export const insights = defineInsights({ events: {}, kpis: {}, funnels: {} });

/** Tells the compiler the names and props of this app's events, so `services.insights.track` refuses a typo. The one registration; `createFiresio({ insights })` is the run time half. */
declare module "@firesio/app" {
  interface InsightsRegister {
    readonly events: typeof insights.events;
  }
}
